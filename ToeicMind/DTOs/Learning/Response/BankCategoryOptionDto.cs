namespace ToeicMind.DTOs.Learning.Response;

public class BankCategoryOptionDto
{
    public int CategoryId { get; set; }
    public int? ParentCategoryId { get; set; }
    public string Name { get; set; } = string.Empty;
    public int Depth { get; set; }
    public bool IsLeaf { get; set; }
    public int QuestionCount { get; set; }
}
