namespace ToeicMind.DTOs.Learning.Response;

public class BankCardsDto
{
    public byte PartNo { get; set; }
    public int TotalQuestions { get; set; }
    public List<BankCardDto> LevelCards { get; set; } = [];
    public List<BankCardDto> CategoryCards { get; set; } = [];
    public List<BankCategoryOptionDto> Categories { get; set; } = [];
}
