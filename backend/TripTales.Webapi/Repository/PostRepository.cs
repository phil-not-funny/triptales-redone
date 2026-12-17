using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using Triptales.Application.Cmd;
using Triptales.Application.Model;
using Triptales.Webapi.Infrastructure;
using Triptales.Webapi.Services;

namespace Triptales.Repository
{
    public class PostRepository : ICrudRepository<Post>
    {
        private readonly TripTalesContext _db;
        private readonly CommentRepository _comments;
        private readonly IFileService _fileService;
        private readonly NotificationRepository _notifRepository;

        public PostRepository(TripTalesContext db, CommentRepository comments, IFileService fileService, NotificationRepository notificationRepository)
        {
            _db = db;
            _comments = comments;
            _fileService = fileService;
            _notifRepository = notificationRepository;
        }

        public async Task<bool> Delete(Guid guid)
        {
            var post = await _db.Posts
                .Include(p => p.Likes)
                .Include(p => p.Comments)
                .Include(p => p.Routes)
                .FirstOrDefaultAsync(p => p.Guid == guid);
            if (post is null) return false;

            // Every foreign key is RESTRICT (see TripTalesContext.OnModelCreating) - that loop
            // also rewrites the owned Day rows and the join tables - so nothing cascades and
            // every dependent has to be removed explicitly before the post itself.
            post.Likes.Clear();
            _db.RemoveRange(post.Days.ToList());
            var routes = post.Routes.ToList();
            RemoveRoutes(routes);
            foreach (var comment in post.Comments.ToList())
                await _comments.RemoveWithDescendants(comment);
            _db.RemoveRange(await _db.Notifications.Where(n => n.Context.Post!.Guid == guid).ToListAsync());

            var pictures = post.AllPictures().ToList();
            _db.Posts.Remove(post);
            await _db.SaveChangesAsync();
            await DeletePictureFiles(pictures);
            await DeleteRouteFiles(routes);
            return true;
        }

        public async Task<List<Post>> GetAll() =>
            await _db.Posts.Include(p => p.Author).Include(p => p.Likes).Include(p => p.Comments).ToListAsync();

        /// <summary>
        /// Finds posts whose title, description or author's username contains <paramref name="term"/> (case-insensitive), newest first.
        /// </summary>
        public async Task<List<Post>> Search(string term, int limit)
        {
            var lowered = term.ToLower();
            return await _db.Posts
                .Include(p => p.Author).Include(p => p.Likes).Include(p => p.Comments)
                .Where(p => p.Title.ToLower().Contains(lowered)
                    || p.Description.ToLower().Contains(lowered)
                    || p.Author.Username.ToLower().Contains(lowered))
                .OrderByDescending(p => p.Id) // CreatedAt only knows the day
                .Take(limit)
                .ToListAsync();
        }

        public async Task<Post?> GetFromGuid(Guid guid) =>
            await _db.Posts
            .Include(p => p.Author)
            .Include(p => p.Likes)
            .Include(p => p.Comments)
                .ThenInclude(c => c.Author)
            .Include(p => p.Comments)
                .ThenInclude(c => c.Likes)
            .Include(p => p.Comments)
                .ThenInclude(c => c.Comments)
            .Include(p => p.Routes)
            .FirstOrDefaultAsync(p => p.Guid == guid);

        public async Task<Post?> GetWithAuthor(Guid guid) =>
            await _db.Posts.Include(p => p.Author).Include(p => p.Routes).FirstOrDefaultAsync(p => p.Guid == guid);

        /// <summary>
        /// Returns up to <paramref name="size"/> posts in random order.
        /// </summary>
        public async Task<List<Post>> GetRandom(int size)
        {
            var random = new Random();
            var posts = await GetAll();
            return posts.OrderBy(_ => random.Next()).Take(size).ToList();
        }

        public async Task<bool> Insert(Post entity)
        {
            _db.Posts.Add(entity);
            await _db.SaveChangesAsync();
            return true;
        }

        public async Task<bool> Update(Post entity)
        {
            _db.Posts.Update(entity);
            await _db.SaveChangesAsync();
            return true;
        }

        public Task SaveChanges() => _db.SaveChangesAsync();

        public async Task ToggleLike(Post post, User user)
        {
            post.Likes.Toggle(user);
            
            bool isLiked = post.Likes.Contains(user);
            await _notifRepository.SyncNotification(isLiked, new(post.Author, NotificationType.POST_LIKE, NotificationContext.ForPost(post, user)));

            await _db.SaveChangesAsync();
        }

        public async Task<bool> UploadImage(Post post, UploadPostPictureCmd cmd)
        {
            var path = await StorePicture(cmd, $"{post.Guid}-post");
            if (path is null) return false;

            post.Pictures.Add(path);
            await _db.SaveChangesAsync();
            return true;
        }

        public async Task<bool> UploadDayImage(Post post, int index, UploadPostPictureCmd cmd)
        {
            var path = await StorePicture(cmd, $"{post.Guid}-day-{index}");
            if (path is null) return false;

            post.Days[index].Pictures.Add(path);
            await _db.SaveChangesAsync();
            return true;
        }

        public void RemoveDays(Post post) => _db.RemoveRange(post.Days.ToList());

        public async Task DeletePictureFiles(IEnumerable<string> paths)
        {
            foreach (var path in paths)
                await _fileService.DeleteFile(Path.GetFileName(path));
        }

        public async Task<bool> UploadRoute(Post post, int? dayIndex, IFormFile gpx)
        {
            List<List<double[]>>? segments;
            using (var stream = gpx.OpenReadStream())
                segments = GpxParser.Parse(stream);
            if (segments is null) return false;

            var filename = $"{post.Guid}-{Guid.NewGuid():N}.gpx";
            await _fileService.UploadRoute(gpx, filename);
            post.Routes.Add(new PostRoute(Path.GetFileNameWithoutExtension(gpx.FileName), filename, segments) { DayIndex = dayIndex });
            await _db.SaveChangesAsync();
            return true;
        }

        public void RemoveRoutes(List<PostRoute> routes) => _db.RemoveRange(routes);

        public async Task DeleteRouteFiles(IEnumerable<PostRoute> routes)
        {
            foreach (var route in routes)
                await _fileService.DeleteRoute(route.File);
        }

        private async Task<string?> StorePicture(UploadPostPictureCmd cmd, string namePrefix)
        {
            if (cmd.Picture is null) return null;

            var filename = $"{namePrefix}-{Guid.NewGuid():N}.jpg";
            return await _fileService.UploadFile(cmd.Picture, filename) ? $"Images/{filename}" : null;
        }
    }
}
