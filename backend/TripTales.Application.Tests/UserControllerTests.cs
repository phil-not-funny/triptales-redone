using System;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Triptales.Application.Cmd;
using Triptales.Application.Model;
using Triptales.Repository;
using Triptales.Webapi.Controllers;
using Triptales.Webapi.Infrastructure;
using Triptales.Webapi.Services;

namespace Triptales.Application.Tests
{
    public sealed class UserControllerTests : IDisposable
    {
        private readonly TestDatabase _database = new();
        private readonly Guid _userGuid;

        public UserControllerTests()
        {
            using var db = _database.CreateContext();
            var user = new User("anna", "anna@example.com", "P@ssword1", "Anna");
            db.Users.AddRange(user, new User("taken", "taken@example.com", "P@ssword2", "Taken"));
            db.SaveChanges();
            _userGuid = user.Guid;
        }

        [Theory]
        [InlineData("taken", "Anna")]
        [InlineData("abc", "Anna")]
        [InlineData("Not Valid", "Anna")]
        [InlineData("anna", "")]
        public async Task PutFlavor_WithInvalidNames_ShouldRejectAndKeepUser(string username, string displayName)
        {
            await using (var db = _database.CreateContext())
                Assert.IsType<BadRequestObjectResult>(
                    await CreateController(db).PutFlavor(new UserFlavorCmd(username, displayName, null, null, null)));

            await using var readDb = _database.CreateContext();
            var user = readDb.Users.Single(u => u.Guid == _userGuid);
            Assert.Equal(("anna", "Anna"), (user.Username, user.DisplayName));
        }

        [Fact]
        public async Task PutFlavor_WithNewUsername_ShouldKeepTokenValid()
        {
            await using (var db = _database.CreateContext())
                Assert.IsType<OkResult>(
                    await CreateController(db).PutFlavor(new UserFlavorCmd("anna.new", "Anna", "Bio", null, null)));

            await using var readDb = _database.CreateContext();
            var me = Assert.IsType<OkObjectResult>((await CreateController(readDb).Me()).Result);
            Assert.Equal("anna.new", Assert.IsType<Triptales.Application.Dtos.UserPrivateDto>(me.Value).Username);
        }

        [Fact]
        public async Task Register_WithTakenEmailInOtherCase_ShouldBeRejected()
        {
            await using var db = _database.CreateContext();
            var result = await CreateController(db).Register(new("newuser", "P@ssword1", "ANNA@example.com", "New"));

            Assert.Equal("Email already exists", Assert.IsType<BadRequestObjectResult>(result).Value);
        }

        /// <summary>Controller for a request with a token that was issued under the username "anna".</summary>
        private UserController CreateController(TripTalesContext db)
        {
            var service = new UserService(db);
            var notifications = new NotificationRepository(db);
            var claims = new[] { new Claim(ClaimTypes.Name, "anna"), new Claim(ClaimTypes.NameIdentifier, _userGuid.ToString()) };
            return new UserController(
                service,
                new UserRepository(db, new LocalFileService(), notifications),
                new ModelConversions(service, notifications),
                new JwtTokenService(new ConfigurationBuilder().Build()))
            {
                ControllerContext = new()
                {
                    HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(new ClaimsIdentity(claims, "Test")) }
                }
            };
        }

        public void Dispose() => _database.Dispose();
    }
}
