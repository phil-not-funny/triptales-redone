using System;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Triptales.Application.Model;
using Triptales.Repository;
using Triptales.Webapi.Infrastructure;
using Triptales.Webapi.Services;

namespace Triptales.Application.Tests
{
    public sealed class NotificationTests
    {
        [Fact]
        public async Task Delete_WithOwnedContext_RemovesNotification()
        {
            using var database = new TestDatabase();
            await using var db = database.CreateContext();
            var recipient = new User("recipient", "recipient@example.com", "P@ssword1", "Recipient")
            {
                Guid = Guid.NewGuid()
            };
            var causer = new User("causer", "causer@example.com", "P@ssword2", "Causer")
            {
                Guid = Guid.NewGuid()
            };
            var notification = new Notification(
                recipient,
                NotificationType.FOLLOW,
                NotificationContext.ForCauser(causer))
            {
                Guid = Guid.NewGuid()
            };

            db.Notifications.Add(notification);
            await db.SaveChangesAsync();

            var repository = new NotificationRepository(db);
            var deleted = await repository.Delete(notification.Guid);

            Assert.True(deleted);
            Assert.Empty(await db.Notifications.ToListAsync());
        }

        [Fact]
        public async Task CommentNotifications_OnNestedComments_IncludeOwningPost()
        {
            using var database = new TestDatabase();
            await using var db = database.CreateContext();
            var author = new User("author", "author@example.com", "P@ssword1", "Author")
            {
                Guid = Guid.NewGuid()
            };
            var causer = new User("causer", "causer@example.com", "P@ssword2", "Causer")
            {
                Guid = Guid.NewGuid()
            };
            var post = new Post(
                "A trip",
                "Trip details",
                author,
                DateOnly.FromDateTime(DateTime.Today),
                DateOnly.FromDateTime(DateTime.Today))
            {
                Guid = Guid.NewGuid()
            };
            var rootComment = new Comment(author, "Root comment", post: post)
            {
                Guid = Guid.NewGuid()
            };
            var reply = new Comment(author, "Reply", rootComment)
            {
                Guid = Guid.NewGuid()
            };
            var nestedReply = new Comment(author, "Nested reply", reply)
            {
                Guid = Guid.NewGuid()
            };

            db.Comments.Add(rootComment);
            db.Comments.Add(reply);
            db.Comments.Add(nestedReply);
            await db.SaveChangesAsync();

            var repository = new CommentRepository(
                db,
                new NotificationRepository(db));
            var comment = await repository.GetFromGuid(nestedReply.Guid);
            Assert.NotNull(comment);

            await repository.ToggleLike(comment, causer);

            var notification = await db.Notifications.SingleAsync();
            Assert.Equal(post.Guid, notification.Context.Post?.Guid);

            var replier = new User("replier", "replier@example.com", "P@ssword3", "Replier")
            {
                Guid = Guid.NewGuid()
            };
            var replyToNested = new Comment(replier, "Another reply", nestedReply)
            {
                Guid = Guid.NewGuid()
            };
            Assert.True(await repository.Insert(replyToNested));

            await using var readDb = database.CreateContext();
            var notifications = await new NotificationRepository(readDb).GetForUser(author.Guid);
            Assert.Equal(2, notifications.Count);
            Assert.All(notifications, item =>
            {
                Assert.Equal(post.Guid, item.Context.Post?.Guid);
                Assert.NotNull(item.Context.Post?.Author);
                Assert.NotNull(item.Context.Comment?.Author);
            });
        }

        [Fact]
        public async Task ReadAllForUser_WhenOthersHaveUnread_ShouldOnlyReadOwn()
        {
            using var database = new TestDatabase();
            await using var db = database.CreateContext();
            var user = new User("reader", "reader@example.com", "P@ssword1", "Reader");
            var other = new User("other", "other@example.com", "P@ssword2", "Other");
            db.Notifications.Add(new(user, NotificationType.VERIFY, new()));
            db.Notifications.Add(new(other, NotificationType.VERIFY, new()));
            await db.SaveChangesAsync();
            var sut = new NotificationRepository(db);

            Assert.True(await sut.ReadAllForUser(user.Guid));

            Assert.Equal(0, sut.GetUnreadCountForUser(user.Guid));
            Assert.Equal(1, sut.GetUnreadCountForUser(other.Guid));
        }

        [Fact]
        public async Task Delete_PostOrCommentWithNotifications_ShouldRemoveThemToo()
        {
            using var database = new TestDatabase();
            var today = DateOnly.FromDateTime(DateTime.Today);
            var author = new User("author", "author@example.com", "P@ssword1", "Author");
            var fan = new User("fan1", "fan@example.com", "P@ssword2", "Fan");
            var post = new Post("A trip", "Trip details", author, today, today);
            var comment = new Comment(fan, "Nice", post: post);
            await using (var db = database.CreateContext())
            {
                db.AddRange(author, fan, post);
                await db.SaveChangesAsync();
                var (posts, comments) = CreateRepositories(db);
                await posts.ToggleLike(post, fan);
                await comments.Insert(comment);
                await comments.Insert(new Comment(author, "Thanks", comment));
                await comments.Insert(new Comment(fan, "Second", post: post));
                Assert.Equal(4, await db.Notifications.CountAsync());
            }

            await using (var db = database.CreateContext())
                Assert.True(await CreateRepositories(db).Comments.Delete(comment.Guid));
            await using (var db = database.CreateContext())
                Assert.Equal(2, await db.Notifications.CountAsync());

            await using (var db = database.CreateContext())
                Assert.True(await CreateRepositories(db).Posts.Delete(post.Guid));
            await using (var db = database.CreateContext())
            {
                Assert.Empty(await db.Notifications.ToListAsync());
                Assert.Empty(await db.Comments.ToListAsync());
                Assert.Empty(await db.Posts.ToListAsync());
            }
        }

        private static (PostRepository Posts, CommentRepository Comments) CreateRepositories(TripTalesContext db)
        {
            var notifications = new NotificationRepository(db);
            var comments = new CommentRepository(db, notifications);
            return (new PostRepository(db, comments, new LocalFileService(), notifications), comments);
        }
    }
}
