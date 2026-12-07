using System;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Triptales.Application.Model;
using Triptales.Repository;
using Triptales.Webapi.Infrastructure;

namespace Triptales.Application.Tests
{
    public sealed class NotificationTests
    {
        [Fact]
        public async Task Delete_WithOwnedContext_RemovesNotification()
        {
            var options = new DbContextOptionsBuilder<TripTalesContext>()
                .UseInMemoryDatabase(Guid.NewGuid().ToString())
                .Options;
            await using var db = new TripTalesContext(options);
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
            var options = new DbContextOptionsBuilder<TripTalesContext>()
                .UseInMemoryDatabase(Guid.NewGuid().ToString())
                .Options;
            await using var db = new TripTalesContext(options);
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

            await using var readDb = new TripTalesContext(options);
            var notifications = await new NotificationRepository(readDb).GetForUser(author.Guid);
            Assert.Equal(2, notifications.Count);
            Assert.All(notifications, item =>
            {
                Assert.Equal(post.Guid, item.Context.Post?.Guid);
                Assert.NotNull(item.Context.Post?.Author);
                Assert.NotNull(item.Context.Comment?.Author);
            });
        }
    }
}
