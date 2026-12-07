namespace ToeicMind.DTOs.Learning.Response;

public class VocabPartDto
{
    public byte PartNo { get; set; }
    public string PartName { get; set; } = string.Empty;
    public int WordCount { get; set; }
    public int LearnedCount { get; set; }
    public int MasteredCount { get; set; }
    public int DueCount { get; set; }
}
