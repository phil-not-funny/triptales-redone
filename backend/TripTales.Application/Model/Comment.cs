using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;

namespace Triptales.Application.Model
{
    public class Comment : BaseEntity
    {
#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider adding the 'required' modifier or declaring as nullable.
        protected Comment() { }
#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider adding the 'required' modifier or declaring as nullable.

        public Comment(User author, string content, Post post, Comment? parent = null)
        {
            Post = post;
            Author = author;
            Content = content;
            CreatedAt = DateTime.UtcNow;
            Parent = parent;
        }

        public Post Post { get; set; }
        public User Author { get; set; }
        public int? ParentId { get; private set; }
        public Comment? Parent { get; set; }
        [MaxLength(5000)]
        public string Content { get; set; }
        public DateTime CreatedAt { get; set; }
        public List<Comment> Comments { get; } = new();
        public List<User> Likes { get; } = new();
        public bool IsDeleted { get; set; } = false;

        public bool IsLikedBy(Guid? userGuid) => userGuid is not null && Likes.Any(u => u.Guid == userGuid);
    }
}
