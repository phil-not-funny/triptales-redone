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
            await RemoveWithDescendants(comment);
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

        /// <summary>
        /// Marks a comment, its complete reply tree and all of their like rows and
        /// notifications as deleted, deepest reply first. Every foreign key in the model is configured
        /// as RESTRICT (see TripTalesContext.OnModelCreating), so dependents have to be
        /// removed explicitly or SQLite rejects the delete. Does not call SaveChanges.
        /// </summary>
        public async Task RemoveWithDescendants(Comment comment)
        {
            await _db.Entry(comment).Collection(c => c.Comments).LoadAsync();
            foreach (var reply in comment.Comments.ToList())
                await RemoveWithDescendants(reply);

            await _db.Entry(comment).Collection(c => c.Likes).LoadAsync();
            comment.Likes.Clear();
            _db.RemoveRange(await _db.Notifications.Where(n => n.Context.Comment!.Guid == comment.Guid).ToListAsync());
            _db.Comments.Remove(comment);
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

            var post = await FindPostForComment(comment);
            await _notifRepository.SyncNotification(isLiked, new(comment.Author, NotificationType.COMMENT_LIKE, NotificationContext.ForCommentReply(comment, user, post)));
            await _db.SaveChangesAsync();
        }

        public async Task<bool> Insert(Comment entity)
        {
            _db.Comments.Add(entity);
            bool success = await _db.SaveChangesAsync().ContinueWith(t => t.Result > 0);
            if (success)
            {
                if (entity.Post is not null)
                    await _notifRepository.Insert(new(entity.Post.Author, NotificationType.POST_COMMENT, NotificationContext.ForPostComment(entity, entity.Author)));
                else if (entity.Parent is not null)
                {
                    var post = await FindPostForComment(entity);
                    await _notifRepository.Insert(new(entity.Parent.Author, NotificationType.COMMENT_REPLY, NotificationContext.ForCommentReply(entity, entity.Author, post)));
                }
            }
            return success;
        }

        private async Task<Post?> FindPostForComment(Comment comment)
        {
            var current = comment;
            while (current.Post is null && current.Parent is not null)
            {
                var parentGuid = current.Parent.Guid;
                var parent = await _db.Comments
                    .Include(c => c.Post)
                    .Include(c => c.Parent)
                    .FirstOrDefaultAsync(c => c.Guid == parentGuid);
                if (parent is null) return null;
                current = parent;
            }

            return current.Post;
        }

        public Task<bool> Update(Comment entity)
        {
            _db.Comments.Update(entity);
            return _db.SaveChangesAsync().ContinueWith(t => t.Result > 0);
        }
    }
}
