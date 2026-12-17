using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using Bogus;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Triptales.Application.Model;
using static Triptales.Application.Model.Post;

namespace Triptales.Webapi.Infrastructure
{
    public class TripTalesContext : DbContext
    {
        public TripTalesContext(DbContextOptions<TripTalesContext> options)
            : base(options)
        {
            // SQLite's own lower() only knows ASCII, so ToLower() in queries would miss "Österreich".
            if (Database.GetDbConnection() is SqliteConnection connection)
                connection.CreateFunction("lower", (string? text) => text?.ToLowerInvariant(), isDeterministic: true);
        }

        public DbSet<User> Users => Set<User>();
        public DbSet<Post> Posts => Set<Post>();
        public DbSet<Comment> Comments => Set<Comment>();
        public DbSet<Notification> Notifications => Set<Notification>();

        // Postgres lowercases unquoted names, so PascalCase tables would need quotes in handwritten SQL.
        // Names set explicitly with ToTable() are not converted, write those in snake_case.
        protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder) =>
            optionsBuilder.UseSnakeCaseNamingConvention();

        protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder) =>
            configurationBuilder.Properties<Enum>().HaveConversion<string>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<Post>().HasMany(p => p.Likes)
                .WithMany(u => u.LikedPosts)
                .UsingEntity(j => j.ToTable("post_likes"));
            modelBuilder.Entity<Comment>().HasMany(c => c.Likes)
                .WithMany(u => u.LikedPostComments)
                .UsingEntity(j => j.ToTable("post_comment_likes"));
            modelBuilder.Entity<User>().HasMany(u => u.Following)
                .WithMany()
                .UsingEntity(j => j.ToTable("user_follows"));
            modelBuilder.Entity<Post>().HasOne(p => p.Author)
                .WithMany(u => u.Posts)
                .OnDelete(DeleteBehavior.Restrict);
            modelBuilder.Entity<Comment>().HasOne(c => c.Author)
                .WithMany(u => u.Comments)
                .OnDelete(DeleteBehavior.Restrict);
            modelBuilder.Entity<Post>().HasMany(p => p.Days).WithOne().IsRequired();
            modelBuilder.Entity<Post>().HasMany(p => p.Routes).WithOne().IsRequired();
            modelBuilder.Entity<Day>().ToTable("days");
            modelBuilder.Entity<PostRoute>().ToTable("post_routes")
                .HasOne(r => r.Day).WithMany().OnDelete(DeleteBehavior.SetNull);
            StoreAsJson(modelBuilder.Entity<Post>().Property(p => p.Places));
            StoreAsJson(modelBuilder.Entity<Day>().Property(d => d.Places));
            StoreAsJson(modelBuilder.Entity<PostRoute>().Property(r => r.Segments));

            // Self-referential Comment hierarchy
            modelBuilder.Entity<Comment>().HasOne(c => c.Parent)
                .WithMany(c => c.Comments)
                .OnDelete(DeleteBehavior.Cascade);

            // NotificationContext shouldnt be its own table
            modelBuilder.Entity<Notification>(notification => notification.OwnsOne(n => n.Context, context =>
            {
                context.HasOne(c => c.Causer).WithMany().HasForeignKey("CauserId").OnDelete(DeleteBehavior.Cascade);
                context.HasOne(c => c.Post).WithMany().HasForeignKey("PostId").OnDelete(DeleteBehavior.Cascade);
                context.HasOne(c => c.Comment).WithMany().HasForeignKey("CommentId").OnDelete(DeleteBehavior.Cascade);
            }));

            foreach (var entityType in modelBuilder.Model.GetEntityTypes())
            {
                foreach (var prop in entityType.GetDeclaredProperties())
                {
                    // Define Guid as alternate key. The database can create a guid fou you.
                    if (prop.Name == "Guid")
                    {
                        modelBuilder.Entity(entityType.ClrType).HasAlternateKey("Guid");
                        prop.ValueGenerated = Microsoft
                            .EntityFrameworkCore
                            .Metadata
                            .ValueGenerated
                            .OnAdd;
                    }
                    // Default MaxLength of string Properties is 255.
                    if (prop.ClrType == typeof(string) && prop.GetMaxLength() is null)
                        prop.SetMaxLength(255);
                    // Seconds with 3 fractional digits.
                    if (prop.ClrType == typeof(DateTime))
                        prop.SetPrecision(3);
                    if (prop.ClrType == typeof(DateTime?))
                        prop.SetPrecision(3);
                }
            }
        }

        private void StoreAsJson<T>(PropertyBuilder<List<T>> property)
        {
            property.HasConversion(
                list => JsonSerializer.Serialize(list, JsonSerializerOptions.Default),
                json => JsonSerializer.Deserialize<List<T>>(json, JsonSerializerOptions.Default)!,
                new ValueComparer<List<T>>((a, b) => ReferenceEquals(a, b), list => list.GetHashCode()));
            if (Database.IsNpgsql())
                property.HasColumnType("jsonb");
        }

        public void SeedDatabase()
        {
            Randomizer.Seed = new Random(11111111);
            var faker = new Faker("de");
            var users = new Faker<User>(locale: "de").CustomInstantiator(f =>
            {
                var username = f.Internet.UserName();
                return new User(username.ToLower(),
                                f.Internet.Email(),
                                f.Internet.Password(),
                                username,
                                f.Lorem.Sentence(20, 6),
                                f.Address.City(),
                                f.Address.County());
            }).Generate(5).ToList();

            // Fixed guids, so tokens of the test accounts stay valid when the database is recreated.
            var admin = new User("admin", "admin@triptales.at", "admin", "Administrator", "This is THE REAL Administrator Account of Triptales.", "Spengergasse 5, Vienna, Austria", "Bauerbar")
            {
                Guid = new Guid("80611703-4931-4516-b569-bba652201415"),
                Verified = true,
                Role = UserRole.Admin
            };
            var intrexx = new User("intrexx", "admin@intrexx.com", "intrexx", "Intrexx GmbH", "This is the true official real account of Intrexx GmbH", "Eugen-Martin-Straße 2, Freiburg, Germany", null)
            {
                Guid = new Guid("dca67e54-a03a-41d5-9b55-7bdefb1318a0"),
                Role = UserRole.User
            };
            Users.Add(admin);
            Users.Add(intrexx);
            Users.AddRange(users);
            SaveChanges();

            var posts = new Faker<Post>(locale: "de")
                .CustomInstantiator(f =>
                {
                    f.Lorem.Locale = "de";

                    var startDateTime = f.Date.Between(DateTime.UtcNow.AddDays(-20), DateTime.UtcNow.AddDays(-1));
                    var startDate = DateOnly.FromDateTime(startDateTime);
                    var endDateTime = f.Date.Between(startDateTime, DateTime.UtcNow);
                    var endDate = DateOnly.FromDateTime(endDateTime);

                    var numberOfDays = f.Random.Int(1, 5);
                    var days = new List<Post.Day>();

                    for (int i = 0; i < numberOfDays; i++)
                    {
                        var totalDaysDifference = endDate.DayNumber - startDate.DayNumber;
                        var dayOffset = i * (totalDaysDifference / Math.Max(1, numberOfDays - 1));
                        var dayDate = startDate.AddDays(dayOffset);

                        var day = new Post.Day(
                            title: f.Lorem.Sentence(5, 2),
                            description: f.Lorem.Sentence(25, 4),
                            date: dayDate
                        );

                        days.Add(day);
                    }

                    var post = new Post(
                        title: f.Lorem.Sentence(7, 2),
                        description: f.Lorem.Sentence(40, 5),
                        author: f.PickRandom(users),
                        startDate: startDate,
                        endDate: endDate,
                        days: days
                    );

                    List<Comment> GenerateComments(int maxDepth, Comment? parent = null, int currentDepth = 0, int genCount = 4)
                    {
                        var comments = new Faker<Comment>("de")
                            .CustomInstantiator(f =>
                            {
                                var comment = new Comment(
                                    content: f.Lorem.Sentence(5, 10),
                                    author: f.PickRandom(users),
                                    parent: parent,
                                    post: post
                                );

                                var likeCount = f.Random.Int(0, users.Count);
                                var randomUsers = users.OrderBy(_ => f.Random.Int()).Take(likeCount).ToList();
                                comment.Likes.AddRange(randomUsers);

                                if (currentDepth < maxDepth)
                                {
                                    var subCommentCount = f.Random.Int(0, 2);
                                    var subComments = GenerateComments(maxDepth, comment, currentDepth + 1, subCommentCount);
                                    comment.Comments.AddRange(subComments);
                                }

                                return comment;
                            })
                            .Generate(f.Random.Int(1, genCount))
                            .ToList();

                        return comments;
                    }

                    var likeCount = f.Random.Int(0, users.Count);
                    var randomUsers = users.OrderBy(_ => f.Random.Int()).Take(likeCount).ToList();
                    post.Likes.AddRange(randomUsers);

                    post.Comments.AddRange(GenerateComments(maxDepth: 3));
                    return post;
                })
                .Generate(10)
                .ToList();
            Posts.AddRange(posts);

            // Fixed post of the admin, so editing/deleting can be tried right after logging in as admin. Easier for testing
            var adminStart = DateOnly.FromDateTime(DateTime.Now).AddDays(-10);
            var returnDay = new Day("Return", "Short hike on the Kapuzinerberg, then back home.", adminStart.AddDays(2))
            {
                Places = new() { new("Franziskischlössl", 47.80515, 13.05896) }
            };
            var salzburg = new Post(
                title: "Test trip to Salzburg",
                description: "A **test post** of the admin account. Feel free to edit or delete it.",
                author: admin,
                startDate: adminStart,
                endDate: adminStart.AddDays(2),
                days: new List<Post.Day>
                {
                    new("Arrival", "Train from Vienna, walk through the old town.", adminStart)
                    {
                        Places = new() { new("Salzburg Hauptbahnhof", 47.81304, 13.04589), new("Getreidegasse", 47.80001, 13.04318), new("Salzburger Dom", 47.79785, 13.04662) }
                    },
                    new("Fortress", "Hohensalzburg in the morning, Mirabell gardens in the afternoon.", adminStart.AddDays(1))
                    {
                        Places = new() { new("Festung Hohensalzburg", 47.79521, 13.0481), new("Schloss Mirabell", 47.80584, 13.04186), new("Stift Nonnberg", 47.79596, 13.05146) }
                    },
                    returnDay,
                });
            salzburg.Routes.Add(new PostRoute("Kapuzinerberg hike", "", new()
            {
                new()
                {
                    new[] { 13.04633, 47.80177 }, new[] { 13.04643, 47.80189 }, new[] { 13.04639, 47.80194 }, new[] { 13.04686, 47.80220 },
                    new[] { 13.04717, 47.80205 }, new[] { 13.04750, 47.80201 }, new[] { 13.04861, 47.80213 }, new[] { 13.04874, 47.80247 },
                    new[] { 13.04855, 47.80267 }, new[] { 13.04856, 47.80302 }, new[] { 13.04880, 47.80322 }, new[] { 13.04925, 47.80337 },
                    new[] { 13.04968, 47.80331 }, new[] { 13.05005, 47.80306 }, new[] { 13.05063, 47.80283 }, new[] { 13.05126, 47.80291 },
                    new[] { 13.05188, 47.80272 }, new[] { 13.05338, 47.80271 }, new[] { 13.05493, 47.80227 }, new[] { 13.05618, 47.80200 },
                    new[] { 13.05776, 47.80192 }, new[] { 13.05795, 47.80212 }, new[] { 13.05803, 47.80248 }, new[] { 13.05708, 47.80359 },
                    new[] { 13.05733, 47.80384 }, new[] { 13.05735, 47.80414 }, new[] { 13.05746, 47.80430 }, new[] { 13.05783, 47.80464 },
                    new[] { 13.05844, 47.80506 }, new[] { 13.05890, 47.80513 },
                }
            })
            { Day = returnDay });
            Posts.Add(salzburg);
            SaveChanges();
        }
    }
}
