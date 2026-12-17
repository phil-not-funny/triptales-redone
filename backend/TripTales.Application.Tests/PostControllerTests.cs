using System;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Triptales.Application.Cmd;
using Triptales.Application.Dtos;
using Triptales.Application.Model;
using Triptales.Controllers;
using Triptales.Repository;
using Triptales.Webapi.Infrastructure;
using Triptales.Webapi.Services;

namespace Triptales.Application.Tests
{
    public sealed class PostControllerTests : IDisposable
    {
        private readonly TestDatabase _database = new();
        private readonly Guid _userGuid;
        private readonly Guid _postGuid;

        public PostControllerTests()
        {
            var today = DateOnly.FromDateTime(DateTime.Today);
            var user = new User("anna", "anna@example.com", "P@ssword1", "Anna");
            var post = new Post("Reise durch Österreich", "Trip", user, today, today);
            using var db = _database.CreateContext();
            db.Posts.Add(post);
            db.SaveChanges();
            (_userGuid, _postGuid) = (user.Guid, post.Guid);
        }

        [Theory]
        [InlineData("Österreich")]
        [InlineData("österreich")]
        [InlineData("ÖSTERREICH")]
        public async Task Search_WithUmlaut_ShouldIgnoreCase(string term)
        {
            await using var db = _database.CreateContext();
            Assert.Single(await CreateControllers(db).Repository.Search(term, 10));
        }

        [Theory]
        [InlineData("nope", "2026-12-02", "2026-12-01", false)]
        [InlineData("2026-12-01", "2026-12-02", "nope", false)]
        [InlineData("2026-12-02", "2026-12-01", "2026-12-01", false)]
        [InlineData("2026-12-01", "2026-12-01", "2026-12-01", true)]
        public async Task AddAndUpdatePost_ShouldOnlyAcceptValidDates(string start, string end, string day, bool valid)
        {
            await using var db = _database.CreateContext();
            var posts = CreateControllers(db).Posts;

            var added = await posts.AddPost(new("Title", "Text", start, end, new() { new("Day", "Text", day) }));
            var updated = await posts.UpdatePost(_postGuid, new("Title", "Text", start, end, new(), new() { new("Day", "Text", day, new(), new(), new()) }, new(), new()));

            Assert.Equal(valid, added is OkObjectResult);
            Assert.Equal(!valid, added is BadRequestObjectResult);
            Assert.Equal(valid, updated is NoContentResult);
            Assert.Equal(!valid, updated is BadRequestObjectResult);
        }

        [Fact]
        public async Task CommentPost_WhenTargetIsMissing_ShouldReturnNotFound()
        {
            await using var db = _database.CreateContext();
            var comments = CreateControllers(db).Comments;

            Assert.IsType<NotFoundObjectResult>(await comments.CommentPost(new(null, Guid.NewGuid(), "Hi")));
            Assert.IsType<NotFoundObjectResult>(await comments.CommentPost(new(Guid.NewGuid(), null, "Hi")));
            Assert.Empty(db.Comments);
        }

        [Fact]
        public async Task LikedComments_ShouldBeMarkedForTheUserWhoLikedThem()
        {
            var comment = await AddComment(new(null, _postGuid, "Comment"));
            var reply = await AddComment(new(comment, null, "Reply"));
            foreach (var guid in new[] { comment, reply })
                await using (var db = _database.CreateContext())
                    await CreateControllers(db).Comments.LikeComment(guid);

            Assert.Equal((1, true), await GetLikes(signedIn: true));
            Assert.Equal((1, false), await GetLikes(signedIn: false));

            async Task<(int, bool)> GetLikes(bool signedIn)
            {
                await using var postDb = _database.CreateContext();
                var post = Assert.IsType<OkObjectResult>((await CreateControllers(postDb, signedIn).Posts.GetPost(_postGuid)).Result);
                var ofPost = Assert.Single(Assert.IsType<PostDto>(post.Value).Comments);

                await using var commentDb = _database.CreateContext();
                var parent = Assert.IsType<OkObjectResult>(await CreateControllers(commentDb, signedIn).Comments.GetComment(comment));
                var ofComment = Assert.Single(Assert.IsType<PostCommentDto>(parent.Value).Comments);

                Assert.Equal((ofPost.LikesCount, ofPost.UserLiked), (ofComment.LikesCount, ofComment.UserLiked));
                return (ofPost.LikesCount, ofPost.UserLiked);
            }
        }

        [Fact]
        public async Task PostsAndComments_ShouldBeReturnedNewestFirst()
        {
            await using (var db = _database.CreateContext())
                await CreateControllers(db).Posts.AddPost(new("Second trip", "Trip", "2026-12-01", "2026-12-02", new()));
            await AddComment(new(null, _postGuid, "First"));
            await AddComment(new(null, _postGuid, "Second"));

            await using var readDb = _database.CreateContext();
            var (posts, _, repository) = CreateControllers(readDb);
            var users = new UserService(readDb);
            var profile = new ModelConversions(users, new NotificationRepository(readDb))
                .ToUserDetailedDto((await users.GetUserByUsername("anna", includePostDetails: true))!);
            var post = Assert.IsType<OkObjectResult>((await posts.GetPost(_postGuid)).Result);

            Assert.Equal(new[] { "Second trip", "Reise durch Österreich" }, profile.Posts.Select(p => p.Title));
            Assert.Equal(new[] { "Second trip", "Reise durch Österreich" }, (await repository.Search("trip", 10)).Select(p => p.Title));
            Assert.Equal(new[] { "Second", "First" }, Assert.IsType<PostDto>(post.Value).Comments.Select(c => c.Content));
        }

        [Fact]
        public async Task Days_ShouldKeepTheirOrderAndRoutes()
        {
            var random = new Random(1);
            string Text() => new(Enumerable.Range(0, 1800).Select(_ => (char)random.Next(33, 126)).ToArray());
            var titles = new[] { "d0", "d1", "d2", "d3", "d4" };
            Guid guid;
            await using (var db = _database.CreateContext())
                guid = (Guid)Assert.IsType<OkObjectResult>(await CreateControllers(db).Posts.AddPost(
                    new("Trip", Text(), "2026-12-01", "2026-12-05", titles.Select(t => new AddPostDayCmd(t, Text(), "2026-12-01")).ToList()))).Value!;

            await using (var db = _database.CreateContext())
            {
                var post = (await CreateControllers(db).Repository.GetWithAuthor(guid))!;
                post.Days[0].Pictures.Add("Images/a.jpg");
                post.Routes.Add(new PostRoute("hike", "", new()) { Day = post.Days[0] });
                await db.SaveChangesAsync();
            }
            var days = await GetDays();
            Assert.Equal(titles, days.Select(d => d.Title));
            var route = Assert.Single(days[0].Routes).Guid;

            var reversed = days.AsEnumerable().Reverse()
                .Select(d => new UpdatePostDayCmd(d.Title, d.Description, "2026-12-01", d.Pictures, d.Places, d.Routes.Select(r => r.Guid).ToList())).ToList();
            await using (var db = _database.CreateContext())
                Assert.IsType<NoContentResult>(await CreateControllers(db).Posts.UpdatePost(
                    guid, new("Trip", "Text", "2026-12-01", "2026-12-05", new(), reversed, new(), new())));
            days = await GetDays();
            Assert.Equal(titles.Reverse(), days.Select(d => d.Title));
            Assert.Equal(route, Assert.Single(days[4].Routes).Guid);
            Assert.Equal("Images/a.jpg", Assert.Single(days[4].Pictures));

            async Task<System.Collections.Generic.List<PostDayDto>> GetDays()
            {
                await using var db = _database.CreateContext();
                var result = Assert.IsType<OkObjectResult>((await CreateControllers(db).Posts.GetPost(guid)).Result);
                return Assert.IsType<PostDto>(result.Value).Days;
            }
        }

        [Fact]
        public async Task Replies_ShouldBelongToThePostButNotBeListedAsItsComments()
        {
            var comment = await AddComment(new(null, _postGuid, new string('x', 5000)));
            var reply = await AddComment(new(comment, null, "Reply"));
            await AddComment(new(reply, null, "Nested"));

            await using var db = _database.CreateContext();
            var (posts, _, repository) = CreateControllers(db);
            Assert.Equal(1, Assert.IsType<System.Collections.Generic.List<PostSmallDto>>(
                Assert.IsType<OkObjectResult>((await posts.GetPosts()).Result).Value).Single().CommentsCount);
            var post = Assert.IsType<PostDto>(Assert.IsType<OkObjectResult>((await posts.GetPost(_postGuid)).Result).Value);
            Assert.Equal((comment, 1), (Assert.Single(post.Comments).Guid, post.Comments[0].CommentsCount));
            Assert.Equal(3, db.Comments.Count(c => c.Post.Guid == _postGuid));

            Assert.IsType<NoContentResult>(await posts.DeletePost(_postGuid));
            Assert.Empty(db.Comments);
        }

        private async Task<Guid> AddComment(AddCommentCmd cmd)
        {
            await using var db = _database.CreateContext();
            var result = Assert.IsType<OkObjectResult>(await CreateControllers(db).Comments.CommentPost(cmd));
            return Assert.IsType<PostCommentDto>(result.Value).Guid;
        }

        private (PostController Posts, CommentController Comments, PostRepository Repository) CreateControllers(TripTalesContext db, bool signedIn = true)
        {
            var users = new UserService(db);
            var notifications = new NotificationRepository(db);
            var comments = new CommentRepository(db, notifications);
            var posts = new PostRepository(db, new LocalFileService(), notifications);
            var conversions = new ModelConversions(users, notifications);
            var identity = signedIn
                ? new ClaimsIdentity(new[] { new Claim(ClaimTypes.NameIdentifier, _userGuid.ToString()) }, "Test")
                : new ClaimsIdentity();
            var context = new ControllerContext { HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(identity) } };
            return (
                new PostController(users, posts, conversions) { ControllerContext = context },
                new CommentController(users, comments, posts, conversions) { ControllerContext = context },
                posts);
        }

        public void Dispose() => _database.Dispose();
    }
}
