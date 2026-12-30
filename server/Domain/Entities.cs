namespace server.Domain;

public sealed class User
{
    public int Id { get; set; }
    public string Login { get; set; } = "";
    public string Name { get; set; } = "";
    public string Role { get; set; } = "User";
    public bool Active { get; set; } = true;
}
public sealed class Book
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string Author { get; set; } = "";
    public string Isbn { get; set; } = "";
    public bool Active { get; set; } = true;
}
public sealed class BookCopy
{
    public int Id { get; set; }
    public int BookId { get; set; }
    public Book Book { get; set; } = null!;
    public string Code { get; set; } = "";
    public bool Active { get; set; } = true;
}
public sealed class Loan
{
    public int Id { get; set; }
    public int BookCopyId { get; set; }
    public BookCopy BookCopy { get; set; } = null!;
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    public DateOnly BorrowedOn { get; set; }
    public DateOnly DueOn { get; set; }
    public DateTime? ReturnedAt { get; set; }
}
public sealed class Notification
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    public int LoanId { get; set; }
    public Loan Loan { get; set; } = null!;
    public string Message { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ClearedAt { get; set; }
}
