using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Cronos;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using Triptales.Webapi.Infrastructure;

namespace Triptales.Webapi.Services
{
    public class CleanupService : BackgroundService
    {
        public class CleanupOptions
        {
            public string Cron { get; set; } = "*/30 * * * *";
            public int ReadNotificationRetentionDays { get; set; } = 30;
        }

        private readonly IServiceScopeFactory _scopeFactory;
        private readonly CronExpression _cron;
        private readonly int _readNotificationRetentionDays;

        public CleanupService(IServiceScopeFactory scopeFactory, IOptions<CleanupOptions> options)
        {
            _scopeFactory = scopeFactory;
            var cleanupOptions = options.Value;
            if (string.IsNullOrWhiteSpace(cleanupOptions.Cron))
                throw new InvalidOperationException("Cleanup:Cron must be configured.");
            if (cleanupOptions.ReadNotificationRetentionDays <= 0)
                throw new InvalidOperationException("Cleanup:ReadNotificationRetentionDays must be greater than zero.");

            _cron = CronExpression.Parse(cleanupOptions.Cron);
            _readNotificationRetentionDays = cleanupOptions.ReadNotificationRetentionDays;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                var next = _cron.GetNextOccurrence(DateTime.UtcNow, TimeZoneInfo.Utc);
                if (next is null) return;

                var delay = next.Value - DateTime.UtcNow;
                if (delay > TimeSpan.Zero)
                    await Task.Delay(delay, stoppingToken);

                using var scope = _scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<TripTalesContext>();
                var cutoff = DateTime.UtcNow.AddDays(-_readNotificationRetentionDays);
                var notifications = await db.Notifications
                    .Where(n => n.Read && n.ReadAt < cutoff)
                    .ToListAsync(stoppingToken);
                if(notifications.Count > 0)
                {
                    db.RemoveRange(notifications);
                    await db.SaveChangesAsync(stoppingToken);
                    Console.Out.WriteLine($"CleanupService: Deleted {notifications.Count} read notifications older than {cutoff}.");
                }
            }
        }
    }
}
