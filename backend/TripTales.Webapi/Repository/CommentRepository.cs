using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Triptales.Application.Model;
using Triptales.Webapi.Infrastructure;

namespace Triptales.Repository
{
    public class CommentRepository : ICrudRepository<Comment>
    {
        private readonly TripTalesContext _db;
        private readonly NotificationRepository _notifRepository;

        public CommentRepository(TripTalesContext db, NotificationRepository notificationRepository)
        {
            _db = db;
            _notifRepository = notificationRepository;
        }

        public async Task<bool> Delete(Guid guid)
        {
            var comment = await _db.Comments.FirstOrDefaultAsync(c => c.Guid == guid);
            if (comment is null) return false;
            _db.Comments.Remove(comment);
            await _db.SaveChangesAsync();
            return true;
        }

        public async Task SoftDelete(Guid guid)
        {
            var comment = await _db.Comments.FirstOrDefaultAsync(c => c.Guid == guid);
            if (comment is null) return;
            comment.IsDeleted = true;
            comment.Content = "[deleted]";
            await _db.SaveChangesAsync();
        }

        public async Task<bool> HasDescendants(Guid guid)
        {
            var comment = await _db.Comments.Include(c => c.Comments).Where(c => c.Guid == guid).FirstOrDefaultAsync();
            return comment?.Comments.Count > 0;
        }

        public Task<List<Comment>> GetAll() =>
            _db.Comments.Include(c => c.Comments)
            .Include(c => c.Author)
            .Include(c => c.Post)
            .Include(c => c.Likes)
            .Include(c => c.Parent)
            .ToListAsync();


        public Task<Comment?> GetFromGuid(Guid guid) =>
            _db.Comments
            .Include(c => c.Comments)
                .ThenInclude(c => c.Comments)
            .Include(c => c.Comments)
                .ThenInclude(c => c.Author)
            .Include(c => c.Comments)
                .ThenInclude(c => c.Likes)
            .Include(c => c.Author)
            .Include(c => c.Post)
            .Include(c => c.Likes)
            .Include(c => c.Parent)
            .FirstOrDefaultAsync(c => c.Guid == guid);


        /// <summary>
        /// Adds <paramref name="user"/> to the likes of <paramref name="comment"/>, or removes the like if it exists.
        /// </summary>
        public async Task ToggleLike(Comment comment, User user)
        {
            comment.Likes.Toggle(user);
            var isLiked = comment.Likes.Contains(user);

            await _notifRepository.SyncNotification(isLiked, new(comment.Author, NotificationType.COMMENT_LIKE, NotificationContext.ForComment(comment, user)));
            await _db.SaveChangesAsync();
        }

        public async Task<bool> Insert(Comment entity)
        {
            _db.Comments.Add(entity);
            bool success = await _db.SaveChangesAsync().ContinueWith(t => t.Result > 0);
            if (success)
            {
                var (recipient, type) = entity.Parent is null
                    ? (entity.Post.Author, NotificationType.POST_COMMENT)
                    : (entity.Parent.Author, NotificationType.COMMENT_REPLY);
                await _notifRepository.Insert(new(recipient, type, NotificationContext.ForComment(entity, entity.Author)));
            }
            return success;
        }

        public Task<bool> Update(Comment entity)
        {
            _db.Comments.Update(entity);
            return _db.SaveChangesAsync().ContinueWith(t => t.Result > 0);
        }
    }
}
