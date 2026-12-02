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
                Notification.NotificationType.FOLLOW,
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
    }
}
