using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Triptales.Application.Model
{
    public enum NotificationType
    {
        // Synced Notifications
        FOLLOW,
        POST_LIKE,
        POST_COMMENT,
        COMMENT_LIKE,
        COMMENT_REPLY,

        // One-Shot Notifcations
        VERIFY,
        NO_VERIFY
    }

    public class Notification : BaseEntity
    {

#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider adding the 'required' modifier or declaring as nullable.
        protected Notification() { }
#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider adding the 'required' modifier or declaring as nullable.

        public Notification(User recipient, NotificationType type, NotificationContext context)
        {
            Recipient = recipient;
            CreatedAt = DateTime.UtcNow;
            Type = type;
            Context = context;
        }

        public User Recipient { get; set; }
        public DateTime CreatedAt { get; private set; }
        public bool Read { get; private set; } = false;
        public DateTime ReadAt { get; private set; }
        public NotificationContext Context { get; set; }
        public NotificationType Type { get; set; }

        public bool Equals(Notification other) =>
            Recipient.Guid == other.Recipient.Guid &&
            Type == other.Type &&
            Context.Causer?.Guid == other.Context.Causer?.Guid &&
            Context.Post?.Guid == other.Context.Post?.Guid &&
            Context.Comment?.Guid == other.Context.Comment?.Guid;

        public void MarkAsRead()
        {
            Read = true;
            ReadAt = DateTime.UtcNow;
        }
    }

    public class NotificationContext
    {
        public NotificationContext() { }

        private NotificationContext(User? causer, Post? post, Comment? comment)
        {
            Causer = causer;
            Post = post;
            Comment = comment;
        }

        public static NotificationContext ForCauser(User causer) => new(causer, null, null);
        public static NotificationContext ForPost(Post post, User causer) => new(causer, post, null);
        public static NotificationContext ForPostComment(Comment comment, User causer) => new(causer, comment.Post, comment);
        public static NotificationContext ForCommentReply(Comment comment, User causer, Post? post) => new(causer, post, comment);

        public User? Causer { get; set; }
        public Post? Post { get; set; }
        public Comment? Comment { get; set; }
    }
}
