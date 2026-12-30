using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using server.Application;
using server.Domain;
using server.Infrastructure;

namespace server.Controllers;

[ApiController]
[Route("api")]
public class BooksController(LibraryDb db) : LibraryControllerBase
{
    [Authorize, HttpGet("books")]
    public async Task<IActionResult> Books([FromQuery] string? q, [FromQuery] bool overdueOnly = false)
    {
        var query = db.Copies.Include(x => x.Book).Where(x => x.Book.Active && x.Active);
        if (!string.IsNullOrWhiteSpace(q)) query = query.Where(x => x.Book.Title.Contains(q) || x.Book.Author.Contains(q) || x.Code.Contains(q));
        var copies = await query.OrderBy(x => x.Book.Title).ThenBy(x => x.Code).ToListAsync();
        var active = await db.Loans.Include(x => x.User).Where(x => x.ReturnedAt == null).ToListAsync();
        var result = copies.Select(c =>
        {
            var loan = active.SingleOrDefault(l => l.BookCopyId == c.Id);
            return new { copyId = c.Id, bookId = c.BookId, c.Code, c.Book.Title, c.Book.Author, c.Book.Isbn,
                borrower = loan?.User.Name, dueOn = loan?.DueOn, overdue = loan != null && loan.DueOn < Today };
        }).Where(x => !overdueOnly || x.overdue);
        return Ok(result);
    }
    [Authorize(Roles = "Admin"), HttpPost("books"), ValidateAntiForgeryToken]
    public async Task<IActionResult> CreateBook(BookInput input)
    {
        if (await db.Copies.AnyAsync(x => x.Code == input.Code.Trim())) return Conflict(new { message = "管理番号が重複しています。" });
        var book = new Book { Title = input.Title.Trim(), Author = input.Author.Trim(), Isbn = input.Isbn?.Trim() ?? "" };
        db.Copies.Add(new BookCopy { Book = book, Code = input.Code.Trim() });
        await db.SaveChangesAsync();
        return Ok(new { book.Id });
    }
    [Authorize(Roles = "Admin"), HttpPut("books/{id:int}"), ValidateAntiForgeryToken]
    public async Task<IActionResult> EditBook(int id, BookInput input)
    {
        var book = await db.Books.FindAsync(id);
        if (book is null) return NotFound();
        book.Title = input.Title.Trim(); book.Author = input.Author.Trim(); book.Isbn = input.Isbn?.Trim() ?? "";
        await db.SaveChangesAsync(); return NoContent();
    }
    [Authorize(Roles = "Admin"), HttpPost("books/{id:int}/copies"), ValidateAntiForgeryToken]
    public async Task<IActionResult> AddCopy(int id, CopyInput input)
    {
        if (!await db.Books.AnyAsync(b => b.Id == id && b.Active)) return NotFound();
        if (await db.Copies.AnyAsync(x => x.Code == input.Code.Trim())) return Conflict(new { message = "管理番号が重複しています。" });
        db.Copies.Add(new BookCopy { BookId = id, Code = input.Code.Trim() }); await db.SaveChangesAsync(); return NoContent();
    }
    [Authorize(Roles = "Admin"), HttpPost("copies/{id:int}/deactivate"), ValidateAntiForgeryToken]
    public async Task<IActionResult> DeactivateCopy(int id)
    {
        var copy = await db.Copies.FindAsync(id);
        if (copy is null) return NotFound();
        if (await db.Loans.AnyAsync(x => x.BookCopyId == id && x.ReturnedAt == null)) return Conflict(new { message = "貸出中の蔵書は利用停止できません。" });
        copy.Active = false; await db.SaveChangesAsync(); return NoContent();
    }
    [Authorize(Roles = "Admin"), HttpGet("books/{id:int}/loans")]
    public async Task<IActionResult> History(int id) => Ok(await db.Loans.Include(x => x.User).Include(x => x.BookCopy)
        .Where(x => x.BookCopy.BookId == id).OrderByDescending(x => x.Id)
        .Select(x => new { x.Id, x.BookCopy.Code, borrower = x.User.Name, x.BorrowedOn, x.DueOn, x.ReturnedAt }).ToListAsync());
}
