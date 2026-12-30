namespace Server.Tests;

public class UnitTest1
{
    [Fact]
    public async Task Cannot_borrow_a_nonexistent_copy()
    {
        await using var connection = new Microsoft.Data.Sqlite.SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();
        var options = new Microsoft.EntityFrameworkCore.DbContextOptionsBuilder<server.Infrastructure.LibraryDb>();
        Microsoft.EntityFrameworkCore.SqliteDbContextOptionsBuilderExtensions.UseSqlite(options, connection);
        await using var db = new server.Infrastructure.LibraryDb(options.Options);
        await db.Database.EnsureCreatedAsync();
        var result = await new server.Application.LoanService(db).Borrow(999, 2, new DateOnly(2026, 4, 15));
        Assert.Equal(server.Application.LoanResult.NotFound, result);
    }
}
