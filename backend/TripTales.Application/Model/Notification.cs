using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Triptales.Application.Model
{
    public class Notification : BaseEntity
    {
        public enum NotificationType
        {
            FOLLOW,
            POST_LIKE,
            POST_COMMENT,
            COMMENT_LIKE,
            COMMENT_REPLY,
            VERIFY
        }

#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider adding the 'required' modifier or declaring as nullable.
        protected Notification() { }
#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider adding the 'required' modifier or declaring as nullable.

        public Notification(User recipient, User causer, NotificationType type)
        {
            Recipient = recipient;
            CreatedAt = DateTime.UtcNow;
            Causer = causer;
            Type = type;
        }

        public User Recipient { get; set; }
        public bool Read { get; set; } = false;
        public DateTime CreatedAt { get; set; }
        public User Causer { get; set; }
        public NotificationType Type { get; set; }
    }
}
