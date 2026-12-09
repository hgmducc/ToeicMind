namespace ToeicMind.DTOs.Learning.Response;

// Thẻ ngân hàng câu hỏi kèm tiến độ
public class BankCardDto
{
    // level-N hoặc cat-N
    public string CardKey { get; set; } = string.Empty;

    // LEVEL hoặc CATEGORY
    public string Kind { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? ShortLabel { get; set; }
    public int TotalQuestions { get; set; }
    public int PracticedCount { get; set; }
    public int CorrectCount { get; set; }
    public int WrongCount { get; set; }

    // NEW, IN_PROGRESS, DONE
    public string Status { get; set; } = string.Empty;

    // Số câu VIP người dùng chưa mở khóa
    public int LockedCount { get; set; }
    public List<string> Children { get; set; } = [];
}
