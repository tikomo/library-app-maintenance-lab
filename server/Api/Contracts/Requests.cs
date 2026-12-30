using System.ComponentModel.DataAnnotations;

namespace server.Controllers;
public record LoginInput([Required] string Login, [Required] string Password);
public record BookInput([Required, StringLength(200)] string Title, [Required, StringLength(200)] string Author, string? Isbn, [Required, StringLength(40)] string Code);
public record CopyInput([Required, StringLength(40)] string Code);
public record BorrowInput(int CopyId);
public record UserInput([Required, StringLength(60)] string Login, [Required, StringLength(100)] string Name, [Required] string Role, bool Active);
public record DateInput(DateOnly Date);
