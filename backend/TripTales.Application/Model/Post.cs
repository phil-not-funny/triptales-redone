using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;

namespace Triptales.Application.Model
{
    public class Post : BaseEntity
    {
        public Post(string title, string description, User author, DateOnly startDate, DateOnly endDate)
        {
            Title = title;
            Description = description;
            Author = author;
            StartDate = startDate;
            EndDate = endDate;
        }

        public Post(string title, string description, User author, DateOnly startDate, DateOnly endDate, List<Day> days) : this(title, description, author, startDate, endDate)
        {
            SetDays(days);
        }

#pragma warning disable CS8618
        protected Post() { }
#pragma warning restore CS8618

        public string Title { get; set; }
        [MaxLength(5000)]
        public string Description { get; set; }
        public User Author { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateOnly StartDate { get; set; }
        public DateOnly EndDate { get; set; }
        public List<string> Pictures { get; set; } = new();
        public List<Place> Places { get; set; } = new();
        public List<PostRoute> Routes { get; } = new();
        public List<User> Likes { get; } = new();
        public List<Day> Days { get; } = new();
        public List<Comment> Comments { get; } = new();

        public bool IsLikedBy(Guid? userGuid) => userGuid is not null && Likes.Any(u => u.Guid == userGuid);

        public List<string> Update(string title, string description, DateOnly startDate, DateOnly endDate, List<string> pictures, List<Day> days, List<Place> places)
        {
            var owned = AllPictures().ToHashSet();

            Title = title;
            Description = description;
            StartDate = startDate;
            EndDate = endDate;
            Places = places;
            Pictures = pictures.Where(owned.Contains).ToList();
            foreach (var day in days)
                day.Pictures = day.Pictures.Where(owned.Contains).ToList();
            SetDays(days);

            return owned.Except(AllPictures()).ToList();
        }

        private void SetDays(List<Day> days)
        {
            for (var i = 0; i < days.Count; i++)
                days[i].Position = i;
            Days.Clear();
            Days.AddRange(days);
        }

        public List<PostRoute> AssignRoutes(List<Guid> ofPost, List<List<Guid>> ofDays)
        {
            foreach (var route in Routes)
            {
                var day = ofDays.FindIndex(d => d.Contains(route.Guid));
                route.Day = day < 0 ? null : Days[day];
            }
            return Routes.Where(r => r.Day is null && !ofPost.Contains(r.Guid)).ToList();
        }

        public IEnumerable<Comment> TopLevelComments() => Comments.Where(c => c.ParentId is null);

        public IEnumerable<string> AllPictures() => Pictures.Concat(Days.SelectMany(d => d.Pictures));

        public class Day(string title, string description, DateOnly date)
        {
            public int Id { get; set; }
            public int Position { get; set; }
            public string Title { get; set; } = title;
            [MaxLength(5000, ErrorMessage = "Day description does not meet Requirements. Max Length = 5000")]
            public string Description { get; set; } = description;
            public DateOnly Date { get; set; } = date;
            public List<string> Pictures { get; set; } = new();
            public List<Place> Places { get; set; } = new();
        }
    }
}
