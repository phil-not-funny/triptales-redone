using System;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Triptales.Webapi.Infrastructure;

namespace Triptales.Application.Tests
{
    public sealed class TestDatabase : IDisposable
    {
        private static readonly string? Postgres = Environment.GetEnvironmentVariable("TEST_POSTGRES");

        private readonly DbContextOptions<TripTalesContext> _options;
        // The database lives only as long as this connection is open.
        private readonly SqliteConnection _sqlite = new("DataSource=:memory:");

        public TestDatabase()
        {
            var builder = new DbContextOptionsBuilder<TripTalesContext>();
            if (string.IsNullOrEmpty(Postgres))
            {
                _sqlite.Open();
                builder.UseSqlite(_sqlite, o => o.UseQuerySplittingBehavior(QuerySplittingBehavior.SplitQuery));
            }
            else
                builder.UseNpgsql($"{Postgres};Database=triptales_test_{Guid.NewGuid():N}", o => o.UseQuerySplittingBehavior(QuerySplittingBehavior.SplitQuery));
            _options = builder.Options;

            using var db = CreateContext();
            db.Database.EnsureCreated();
        }

        public TripTalesContext CreateContext() => new(_options);

        public void Dispose()
        {
            using (var db = CreateContext())
                db.Database.EnsureDeleted();
            _sqlite.Dispose();
        }
    }
}
