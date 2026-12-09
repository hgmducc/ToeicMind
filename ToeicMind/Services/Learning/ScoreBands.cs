using ToeicMind.DTOs.Exams.Response;

namespace ToeicMind.Services.Learning;

// Quy đổi điểm kỹ năng sang Level
public static class ScoreBands
{
    public const int SkillMax = 495;

    public static byte LevelFor(int skillScaled) =>
        skillScaled switch
        {
            < 200 => 1,
            < 300 => 2,
            < 400 => 3,
            _ => 4,
        };

    // Quy về thang 100 câu
    public static int Per100(int correct, int total) =>
        total <= 0 ? 0 : Math.Clamp((int)Math.Round(100.0 * correct / total, MidpointRounding.AwayFromZero), 0, 100);

    public static LevelInfoDto? Info(byte? levelNo, IEnumerable<LevelCatalogDto> levels) =>
        levelNo is not { } no
            ? null
            : levels
                .Where(l => l.LevelNo == no)
                .Select(l => new LevelInfoDto
                {
                    LevelNo = l.LevelNo,
                    Name = l.NameVi,
                    ShortLabel = l.ShortLabel,
                })
                .FirstOrDefault();

    // Điểm TOEIC là bội số của 5
    public static int RoundUp5(double value) => (int)Math.Ceiling(value / 5.0) * 5;
}
