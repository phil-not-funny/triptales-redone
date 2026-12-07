using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Triptales.Application.Model;
using Triptales.Webapi.Infrastructure;

namespace Triptales.Repository
{
    public class NotificationRepository : ICrudRepository<Notification>
    {
        private readonly TripTalesContext _db;

        public NotificationRepository(TripTalesContext db)
        {
            _db = db;
        }

        public async Task<bool> Delete(Guid guid)
        {
            var notif = await _db.Notifications.FirstOrDefaultAsync(n => n.Guid == guid);
            if (notif is null) return false;
            _db.Notifications.Remove(notif);
            await _db.SaveChangesAsync();
            return true;
        }

        public Task<List<Notification>> GetAll() =>
            IncludeAll(_db.Notifications)
            .ToListAsync();

        public Task<List<Notification>> GetForUser(Guid guid) =>
            IncludeAll(_db.Notifications)
            .Where(n => n.Recipient.Guid == guid)
            .ToListAsync();

        public int GetUnreadCountForUser(Guid guid) =>
            _db.Notifications
            .Include(n => n.Recipient)
            .Where(n => n.Recipient.Guid == guid && !n.Read)
            .Count();
        public Task<Notification?> GetFromGuid(Guid guid) =>
            IncludeAll(_db.Notifications)
            .FirstOrDefaultAsync(n => n.Guid == guid);

        public Task<bool> Insert(Notification entity)
        {
            // ignore actions where recipient and causer are the same person (ex. liking your own post)
            if (entity.Context.Causer is not null && entity.Context.Causer.Guid == entity.Recipient.Guid)
                return Task.FromResult(false);

            _db.Notifications.Add(entity);
            return _db.SaveChangesAsync().ContinueWith(t => t.Result > 0);
        }

        public async Task<bool> ExistsSimilar(Notification entity)
        {
            var userNotifications = await GetForUser(entity.Recipient.Guid);
            return userNotifications.Any(n => n.Equals(entity));
        }

        public async Task<Guid?> GetSimilar(Notification entity)
        {
            var userNotifications = await GetForUser(entity.Recipient.Guid);
            return userNotifications.FirstOrDefault(n => n.Equals(entity))?.Guid;
        }

        public async Task<bool> TryInsert(Notification entity)
        {
            if (!await ExistsSimilar(entity))
                return await Insert(entity);
            else
                return false;
        }

        public async Task<bool> TryDelete(Notification entity)
        {
            var similar = await GetSimilar(entity);
            if (similar.HasValue)
                return await Delete(similar.Value);
            return false;
        }

        /// <summary>
        /// Syncs a current Notification with the given condition
        /// </summary>
        /// <param name="condition">true = TryInsert; false = TryDelete</param>
        /// <param name="entity"></param>
        public async Task SyncNotification(bool condition, Notification entity)
        {
            if (condition)
                await TryInsert(entity);
            else
                await TryDelete(entity);
        }

        public Task<bool> Update(Notification entity)
        {
            _db.Notifications.Update(entity);
            return _db.SaveChangesAsync().ContinueWith(t => t.Result > 0);
        }

        public async Task<bool> ReadAllForUser(Guid guid)
        {
            var notifs = await _db.Notifications.Include(n => n.Recipient).Where(n => !n.Read).ToListAsync();
            foreach (var notif in notifs)
            {
                notif.MarkAsRead();
                _db.Notifications.Update(notif);
            }
            return await _db.SaveChangesAsync() > 0;
        }

        private static IQueryable<Notification> IncludeAll(IQueryable<Notification> query) =>
            query.Include(n => n.Recipient)
                 .Include(n => n.Context.Causer)
                 .Include(n => n.Context.Post).ThenInclude(p => p!.Author)
                 .Include(n => n.Context.Comment).ThenInclude(c => c!.Author)
                 .Include(n => n.Context.Comment);
    }
}
