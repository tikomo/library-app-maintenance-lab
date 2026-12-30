using Microsoft.EntityFrameworkCore;
using server.Domain;
using server.Infrastructure;

namespace server.Application;
public enum LoanResult { Success, NotFound, Conflict }

public sealed class LoanService(LibraryDb db)
{
    public async Task<LoanResult> Borrow(int copyId, int userId, DateOnly today)
    {
        if (!await db.Copies.AnyAsync(x => x.Id == copyId && x.Active && x.Book.Active))
            return LoanResult.NotFound;
        db.Loans.Add(new Loan { BookCopyId = copyId, UserId = userId, BorrowedOn = today, DueOn = today.AddDays(14) });
        try { await db.SaveChangesAsync(); return LoanResult.Success; }
        catch (DbUpdateException ex) when (ex.InnerException is Microsoft.Data.Sqlite.SqliteException { SqliteErrorCode: 19, SqliteExtendedErrorCode: 2067 })
        { return LoanResult.Conflict; }
    }

    public async Task<LoanResult> Return(int loanId, int userId)
    {
        var count = await db.Loans.Where(x => x.Id == loanId && x.UserId == userId && x.ReturnedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.ReturnedAt, DateTime.UtcNow));
        return count == 0 ? LoanResult.Conflict : LoanResult.Success;
    }
}
