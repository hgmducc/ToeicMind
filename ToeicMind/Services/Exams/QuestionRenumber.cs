using System.Text.RegularExpressions;

namespace ToeicMind.Services.Exams;

// Đánh lại số câu trong văn bản khi chép nội dung sang nhóm ở vị trí khác (bản C# của renumberText bên admin).
// Chỉ đổi số ở các mẫu chắc chắn là số câu: chỗ trống ____131____, "Questions 131-134", "Câu 131–134".
// Số khác (giờ, số điện thoại 555-0143…) giữ nguyên.
public static partial class QuestionRenumber
{
    [GeneratedRegex(@"(_{2,}\s*)([0-9]{1,3})(\s*_{2,})")]
    private static partial Regex Blank();

    [GeneratedRegex(
        @"\b(Questions?\s+)([0-9]{1,3})(?:(\s*(?:-|–|—|to|through|and)\s*)([0-9]{1,3}))?\b",
        RegexOptions.IgnoreCase
    )]
    private static partial Regex English();

    [GeneratedRegex(
        @"(Câu(?:\s+hỏi)?\s+)([0-9]{1,3})(?:(\s*(?:-|–|—|đến|tới|và)\s*)([0-9]{1,3}))?(?![0-9])",
        RegexOptions.IgnoreCase
    )]
    private static partial Regex Vietnamese();

    // map: số câu ở nhóm nguồn → số câu ở nhóm đích (theo vị trí trong nhóm)
    public static string? Apply(string? text, IReadOnlyDictionary<int, int> map)
    {
        if (string.IsNullOrEmpty(text) || map.Count == 0)
            return text;
        string No(string value) => map.TryGetValue(int.Parse(value), out var to) ? to.ToString() : value;
        string Range(Match m)
        {
            if (!map.ContainsKey(int.Parse(m.Groups[2].Value)))
                return m.Value;
            var tail = m.Groups[3].Success ? m.Groups[3].Value + No(m.Groups[4].Value) : string.Empty;
            return m.Groups[1].Value + No(m.Groups[2].Value) + tail;
        }
        text = Blank().Replace(text, m => m.Groups[1].Value + No(m.Groups[2].Value) + m.Groups[3].Value);
        text = English().Replace(text, Range);
        return Vietnamese().Replace(text, Range);
    }

    // Ghép số câu theo vị trí: câu thứ i của nhóm nguồn ứng với câu thứ i của nhóm đích.
    public static Dictionary<int, int> Map(IEnumerable<short> from, IEnumerable<short> to) =>
        from.Order().Zip(to.Order()).ToDictionary(p => (int)p.First, p => (int)p.Second);
}
