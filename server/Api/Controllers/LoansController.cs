using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using server.Application;
using server.Domain;
using server.Infrastructure;

namespace server.Controllers;

[ApiController]
[Route("api")]
public class LoansController(LibraryDb db, LoanService loans) : LibraryControllerBase
{
    [Authorize, HttpGet("loans/mine")]
    public async Task<IActionResult> Mine()
    {
        var loans = await db.Loans.Include(x => x.BookCopy).ThenInclude(x => x.Book)
            .Where(x => x.UserId == UserId && x.ReturnedAt == null).ToListAsync();
        return Ok(loans.Select(x => new { x.Id, x.BookCopy.Code, x.BookCopy.Book.Title, x.BorrowedOn, x.DueOn, overdue = x.DueOn < Today }));
    }
    [Authorize, HttpPost("loans"), ValidateAntiForgeryToken]
    public async Task<IActionResult> Borrow(BorrowInput input)
    {
        return await loans.Borrow(input.CopyId, UserId, Today) switch
        {
            LoanResult.Success => NoContent(),
            LoanResult.NotFound => NotFound(new { message = "蔵書が見つかりません。" }),
            _ => Conflict(new { message = "この本はすでに貸出中です。" })
        };
    }
    [Authorize, HttpPost("loans/{id:int}/return"), ValidateAntiForgeryToken]
    public async Task<IActionResult> Return(int id)
    {
        return await loans.Return(id, UserId) == LoanResult.Success
            ? NoContent() : Conflict(new { message = "返却できる貸出が見つかりません。" });
    }
}
