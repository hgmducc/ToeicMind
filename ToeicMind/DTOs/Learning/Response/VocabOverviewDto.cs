namespace ToeicMind.DTOs.Learning.Response;

public class VocabOverviewDto
{
    public int TotalWords { get; set; }
    public int NewWords { get; set; }
    public int LearningWords { get; set; }
    public int MasteredWords { get; set; }
    public int DueNow { get; set; }
    public int NewToday { get; set; }
    public int ReviewedToday { get; set; }
    public int NewPerDay { get; set; }

    // Từ VIP chưa mở khóa
    public int LockedWords { get; set; }
    public List<VocabSetDto> Sets { get; set; } = [];
}
