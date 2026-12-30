using Microsoft.EntityFrameworkCore;
using server.Infrastructure;

namespace server.Application;
public sealed class OverdueService(LibraryDb db)
{
    public async Task<int> Run(DateOnly date, CancellationToken ct = default)
    {
        var candidates = await db.Loans.Include(x => x.BookCopy).ThenInclude(x => x.Book)
            .Where(x => x.ReturnedAt == null && x.DueOn < date && !db.Notifications.Any(n => n.LoanId == x.Id))
            .ToListAsync(ct);
        var count = 0;
        foreach (var loan in candidates)
        {
            count += await db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO "Notifications" ("UserId", "LoanId", "Message", "CreatedAt")
                SELECT {loan.UserId}, {loan.Id}, {loan.BookCopy.Book.Title + " の返却期限を過ぎています。"}, {DateTime.UtcNow}
                WHERE EXISTS (SELECT 1 FROM "Loans" WHERE "Id" = {loan.Id} AND "ReturnedAt" IS NULL AND "DueOn" < {date})
                ON CONFLICT ("LoanId") DO NOTHING
                """, ct);
        }
        return count;
    }
}
public sealed class OverdueWorker(IServiceScopeFactory scopes, ILogger<OverdueWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope = scopes.CreateScope();
                await scope.ServiceProvider.GetRequiredService<OverdueService>().Run(DateOnly.FromDateTime(DateTime.Now), stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            catch (Exception ex) { logger.LogError(ex, "期限確認に失敗しました"); }
            await Task.Delay(DateTime.Today.AddDays(1) - DateTime.Now, stoppingToken);
        }
    }
}
