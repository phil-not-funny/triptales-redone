using System.Linq;
using Xunit;

namespace Triptales.Application.Tests
{
    public sealed class DatabaseTests
    {
        [Fact]
        public void SeedDatabase_ShouldFillAnEmptyDatabase()
        {
            using var database = new TestDatabase();
            using (var db = database.CreateContext())
                db.SeedDatabase();

            using var readDb = database.CreateContext();
            Assert.True(readDb.Users.Single(u => u.Username == "admin").CheckPassword("admin"));
            Assert.Equal(11, readDb.Posts.Count());
        }
    }
}
