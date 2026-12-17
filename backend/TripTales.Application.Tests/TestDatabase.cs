using System;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Triptales.Webapi.Infrastructure;

namespace Triptales.Application.Tests
{
    /// <summary>
    /// Empty in-memory SQLite database. Unlike the EF InMemory provider it enforces foreign keys and unique indexes.
    /// </summary>
    public sealed class TestDatabase : IDisposable
    {
        // The database lives only as long as this connection is open.
        private readonly SqliteConnection _connection = new("DataSource=:memory:");

        public TestDatabase()
        {
            _connection.Open();
            using var db = CreateContext();
            db.Database.EnsureCreated();
        }

        public TripTalesContext CreateContext() =>
            new(new DbContextOptionsBuilder<TripTalesContext>().UseSqlite(_connection).Options);

        public void Dispose() => _connection.Dispose();
    }
}
