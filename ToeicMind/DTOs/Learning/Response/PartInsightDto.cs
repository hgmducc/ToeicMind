namespace ToeicMind.DTOs.Learning.Response;

// UNTESTED, WEAK (<60%), FAIR (60–79%), STRONG (≥80%)
public class PartInsightDto
{
    public byte PartNo { get; set; }
    public string PartName { get; set; } = string.Empty;
    public string Skill { get; set; } = string.Empty;
    public int TotalQuestions { get; set; }
    public int Answered { get; set; }
    public int Correct { get; set; }
    public double? AccuracyPercent { get; set; }
    public string Status { get; set; } = string.Empty;
}
