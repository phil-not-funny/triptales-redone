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
            _db.Notifications
            .Include(n => n.Recipient)
            .Include(n => n.Causer)
            .ToListAsync();

        public Task<List<Notification>> GetForUser(Guid guid) =>
            _db.Notifications
            .Include(n => n.Recipient)
            .Include(n => n.Causer)
            .Where(n => n.Recipient.Guid == guid)
            .ToListAsync();

        public Task<Notification?> GetFromGuid(Guid guid) => 
            _db.Notifications
            .Include(n => n.Recipient)
            .Include(n => n.Causer)
            .FirstOrDefaultAsync(n => n.Guid == guid);

        public Task<bool> Insert(Notification entity)
        {
            _db.Notifications.Add(entity);
            return _db.SaveChangesAsync().ContinueWith(t => t.Result > 0);
        }

        public Task<bool> Update(Notification entity)
        {
            _db.Notifications.Update(entity);
            return _db.SaveChangesAsync().ContinueWith(t => t.Result > 0);
        }
    }
}
