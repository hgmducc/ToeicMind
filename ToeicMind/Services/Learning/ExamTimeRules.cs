namespace ToeicMind.Services.Learning;

// Quy tắc thời gian Luyện thi
public static class ExamTimeRules
{
    public const int FullSeconds = 7200;
    public const int ListeningSeconds = 2700;
    public const int ReadingSeconds = 4500;
    public const int MinSeconds = 60;
    public const int MaxSeconds = 14400;

    // Giây mặc định mỗi câu khi bảng PartSetting chưa có giá trị: Nghe 27 giây, Đọc 45 giây.
    public static int DefaultSecondsPerQuestion(byte partNo) => partNo <= 4 ? 27 : 45;

    // null nếu Scope = PART
    public static int? DefaultFor(string scope) =>
        scope switch
        {
            AttemptScope.Full => FullSeconds,
            AttemptScope.Listening => ListeningSeconds,
            AttemptScope.Reading => ReadingSeconds,
            _ => null,
        };

    private static readonly Dictionary<byte, int> PartMinutes = new()
    {
        [1] = 5,
        [2] = 10,
        [3] = 20,
        [4] = 15,
        [5] = 10,
        [6] = 10,
        [7] = 55,
    };

    // Part 1–7: 5, 10, 20, 15, 10, 10, 55 phút
    public static int ForParts(IEnumerable<byte> partNos) =>
        Math.Clamp(partNos.Distinct().Sum(p => PartMinutes.GetValueOrDefault(p) * 60), MinSeconds, MaxSeconds);

    // Dùng cho bài kiểm tra đầu vào
    public static int Suggested(
        IEnumerable<(byte PartNo, int QuestionCount)> parts,
        IReadOnlyDictionary<byte, short?> secondsPerQuestion
    )
    {
        var seconds = parts.Sum(p =>
            p.QuestionCount
            * (secondsPerQuestion.GetValueOrDefault(p.PartNo) is { } v ? v : DefaultSecondsPerQuestion(p.PartNo))
        );
        return Math.Clamp(seconds, MinSeconds, MaxSeconds);
    }
}
