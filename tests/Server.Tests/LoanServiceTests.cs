using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using server.Application;
using server.Infrastructure;

namespace Server.Tests;

public class LoanServiceTests
{
    [Fact]
    public async Task Borrow_prevents_second_loan_and_return_requires_owner()
    {
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();
        var options = new DbContextOptionsBuilder<LibraryDb>().UseSqlite(connection).Options;
        await using (var setup = new LibraryDb(options)) await setup.Database.EnsureCreatedAsync();
        var today = new DateOnly(2026, 12, 30);
        await using (var db = new LibraryDb(options))
        {
            Assert.Equal(LoanResult.Success, await new LoanService(db).Borrow(1, 2, today));
            var loan = await db.Loans.SingleAsync();
            Assert.Equal(today.AddDays(14), loan.DueOn);
        }
        await using (var db = new LibraryDb(options))
            Assert.Equal(LoanResult.Conflict, await new LoanService(db).Borrow(1, 3, today));
        await using (var db = new LibraryDb(options))
        {
            var id = (await db.Loans.SingleAsync()).Id;
            Assert.Equal(LoanResult.Conflict, await new LoanService(db).Return(id, 3));
            Assert.Equal(LoanResult.Success, await new LoanService(db).Return(id, 2));
            Assert.Equal(LoanResult.Conflict, await new LoanService(db).Return(id, 2));
        }
        await using (var db = new LibraryDb(options))
            Assert.Equal(LoanResult.Success, await new LoanService(db).Borrow(1, 3, today));
    }

    [Fact]
    public async Task Overdue_notifications_are_created_once_and_not_for_returned_loans()
    {
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();
        var options = new DbContextOptionsBuilder<LibraryDb>().UseSqlite(connection).Options;
        await using var db = new LibraryDb(options);
        await db.Database.EnsureCreatedAsync();
        var today = new DateOnly(2026, 12, 30);
        var loans = new LoanService(db);
        Assert.Equal(LoanResult.Success, await loans.Borrow(1, 2, today));
        Assert.Equal(LoanResult.Success, await loans.Borrow(2, 2, today));
        var returnedId = (await db.Loans.SingleAsync(x => x.BookCopyId == 2)).Id;
        Assert.Equal(LoanResult.Success, await loans.Return(returnedId, 2));
        var service = new OverdueService(db);
        Assert.Equal(0, await service.Run(today.AddDays(14)));
        Assert.Equal(1, await service.Run(today.AddDays(15)));
        Assert.Equal(0, await service.Run(today.AddDays(15)));
        Assert.Equal(1, await db.Notifications.CountAsync());
    }
}
