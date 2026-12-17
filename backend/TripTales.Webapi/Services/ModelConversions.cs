using System;
using System.Collections.Generic;
using System.Linq;
using Triptales.Application.Dtos;
using Triptales.Application.Model;
using Triptales.Repository;

namespace Triptales.Webapi.Services
{
    public class ModelConversions
    {
        private readonly UserService _userService;
        private readonly NotificationRepository _notifRepository;

        public ModelConversions(UserService userService, NotificationRepository notifRepository)
        {
            _userService = userService;
            _notifRepository = notifRepository;
        }

        public UserDetailedDto ToUserDetailedDto(User user, bool userFollowing = false, Guid? authenticatedGuid = null) =>
            new(
                user.Guid,
                user.Username,
                user.DisplayName,
                user.Verified,
                user.Biography,
                user.PlaceOfResidence,
                user.FavoriteDestination,
                user.MemberSince.ToString(),
                _userService.GetFollowers(user.Guid).Count,
                user.ProfilePicture,
                user.BannerImage,
                user.Posts.Count > 0 ? user.Posts.OrderByDescending(p => p.Id).Select(p => ToPostSmallDto(p, p.IsLikedBy(authenticatedGuid))).ToList() : [],
                userFollowing);

        public UserPublicSmallDto ToUserPublicSmallDto(User user) =>
            new(user.Guid, user.Username, user.DisplayName, user.Verified, user.ProfilePicture);

        public UserPublicDto ToUserPublicDto(User user) => new(
            user.Guid, user.Username, user.DisplayName, user.Verified, user.ProfilePicture,
            user.Following.Count > 0 ? user.Following.Select(ToUserPublicSmallDto).ToList() : []);

        public UserPrivateDto ToUserPrivateDto(User user) =>
            new(user.Guid, user.Username, user.DisplayName, user.Email, user.ProfilePicture, user.Role.ToString(), _notifRepository.GetUnreadCountForUser(user.Guid), _userService.GetFriendGuids(user.Guid));

        public PostSmallDto ToPostSmallDto(Post a, bool userLiked = false) => new(
                a.Guid,
                a.Title,
                a.Description,
                ToUserPublicSmallDto(a.Author),
                a.StartDate.ToString(),
                a.EndDate.ToString(),
                ToLocalDate(a.CreatedAt),
                a.Likes.Count,
                userLiked,
                a.TopLevelComments().Count(),
                a.Pictures.FirstOrDefault());

        public PostDto ToPostDto(Post a, Guid? authenticatedGuid = null, bool userCommented = false) => new(
                a.Guid,
                a.Title,
                a.Description,
                ToUserPublicSmallDto(a.Author),
                a.StartDate.ToString(),
                a.EndDate.ToString(),
                ToLocalDate(a.CreatedAt),
                a.Likes.Count,
                a.Days.Select(d => ToPostDayDto(d, ToPostRouteDtos(a, d))).ToList(),
                a.IsLikedBy(authenticatedGuid),
                a.TopLevelComments().Count(),
                a.TopLevelComments().OrderByDescending(c => c.Id).Select(c => ToPostCommentDto(c, authenticatedGuid, subComments: false)).ToList(),
                userCommented,
                a.Pictures.ToList(),
                a.Places,
                ToPostRouteDtos(a, null));

        public PostCommentDto ToPostCommentDto(Comment c, Guid? authenticatedGuid = null, bool subComments = true) => new(
                c.Guid,
                ToUserPublicSmallDto(c.Author),
                c.Content,
                ToLocalDate(c.CreatedAt),
                c.Comments.Count > 0 && subComments ? c.Comments.OrderBy(s => s.Id).Select(s => ToPostCommentDto(s, authenticatedGuid, subComments: false)).ToList() : [],
                c.Comments.Count,
                c.Likes.Count,
                c.IsLikedBy(authenticatedGuid),
                c.IsDeleted);

        private static string ToLocalDate(DateTime utc) => DateOnly.FromDateTime(utc.ToLocalTime()).ToString();

        private static List<PostRouteDto> ToPostRouteDtos(Post a, Post.Day? day) =>
            a.Routes.Where(r => r.Day == day).OrderBy(r => r.Id).Select(r => new PostRouteDto(r.Guid, r.Name, r.Segments)).ToList();

        public PostDayDto ToPostDayDto(Post.Day d, List<PostRouteDto> routes) => new(d.Title, d.Description, d.Date.ToString(), d.Pictures.ToList(), d.Places, routes);

        public NotificationDto ToNotificationDto(Notification n) => new(
            n.Guid,
            n.Read,
            DateTime.SpecifyKind(n.CreatedAt, DateTimeKind.Utc),            n.Type.ToString(),
            ToNotificationContextDro(n.Context));

        public NotificationContextDto ToNotificationContextDro(NotificationContext c) => new(
            c.Causer is not null ? ToUserPublicSmallDto(c.Causer) : null,
            c.Post is not null ? ToPostSmallDto(c.Post) : null,
            c.Comment is not null ? ToPostCommentDto(c.Comment) : null);
    }
}
