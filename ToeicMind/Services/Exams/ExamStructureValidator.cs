using ToeicMind.DTOs.Exams.Request;
using ToeicMind.DTOs.Exams.Response;

namespace ToeicMind.Services.Exams;

// Cấu trúc bắt buộc của một đề TOEIC đầy đủ (200 câu, 7 Part); thiếu hoặc sai thì không cho lưu.
// Cùng quy tắc với sp_ValidateExam phần cấu trúc; media, bản dịch, giải thích vẫn chỉ chặn khi xuất bản.
public static class ExamStructureValidator
{
    private static readonly (short First, short Last, int MinSize, int MaxSize)[] Parts =
    [
        (1, 6, 1, 1),
        (7, 31, 1, 1),
        (32, 70, 3, 3),
        (71, 100, 3, 3),
        (101, 130, 1, 1),
        (131, 146, 4, 4),
        (147, 200, 2, 5),
    ];

    public static List<ExamIssueDto> Validate(IReadOnlyList<SaveImportedGroupRequestDto> groups)
    {
        var issues = new List<ExamIssueDto>();
        void Add(string code, string message, byte? partNo = null, int? groupId = null) =>
            issues.Add(
                new()
                {
                    Code = code,
                    Message = message,
                    PartNo = partNo,
                    GroupId = groupId,
                }
            );

        foreach (var group in groups.Where(g => g.PartNo is >= 1 and <= 7))
        {
            var (first, last, minSize, maxSize) = Parts[group.PartNo - 1];
            var numbers = group.Questions.Select(q => (int)q.QuestionNo).Order().ToList();
            var label = numbers.Count == 0 ? $"nhóm thứ tự {group.GroupOrder}" : $"nhóm câu {Range(numbers)}";
            if (numbers.Count < minSize || numbers.Count > maxSize)
            {
                var size = minSize == maxSize ? $"đúng {minSize}" : $"từ {minSize} đến {maxSize}";
                Add(
                    "GROUP_SIZE_INVALID",
                    $"Part {group.PartNo} · {label}: mỗi nhóm Part {group.PartNo} phải có {size} câu, hiện có {numbers.Count}.",
                    group.PartNo,
                    group.GroupId
                );
            }

            if (numbers.Count > 1 && numbers[^1] - numbers[0] + 1 != numbers.Count)
            {
                Add(
                    "GROUP_NOT_CONSECUTIVE",
                    $"Part {group.PartNo} · {label}: các câu trong một nhóm phải liên tiếp.",
                    group.PartNo,
                    group.GroupId
                );
            }

            foreach (var no in numbers.Where(n => n < first || n > last))
            {
                Add(
                    "QUESTION_NUMBER_INVALID",
                    $"Câu {no} đang nằm trong Part {group.PartNo} nhưng Part {group.PartNo} chỉ gồm câu {first}–{last}.",
                    group.PartNo,
                    group.GroupId
                );
            }

            if (group.PartNo is 6 or 7 && string.IsNullOrWhiteSpace(group.PassageHtml))
                Add("PASSAGE_REQUIRED", $"Part {group.PartNo} · {label}: thiếu đoạn văn.", group.PartNo, group.GroupId);

            var labels = group.PartNo == 2 ? "ABC" : "ABCD";
            foreach (var question in group.Questions.OrderBy(q => q.QuestionNo))
            {
                var where = $"Part {group.PartNo} · Câu {question.QuestionNo}";
                var missing = labels
                    .Where(l =>
                        question.Options.FirstOrDefault(o => o.OptionLabel == l.ToString()) is not { } option
                        || string.IsNullOrWhiteSpace(option.OptionText)
                    )
                    .ToList();
                if (missing.Count > 0 || question.Options.Count != labels.Length)
                {
                    Add(
                        "OPTIONS_INCOMPLETE",
                        $"{where}: cần đủ {labels.Length} phương án {string.Join(", ", labels.ToCharArray())} có nội dung"
                            + (missing.Count > 0 ? $" (đang trống: {string.Join(", ", missing)})." : "."),
                        group.PartNo,
                        group.GroupId
                    );
                }

                if (question.Options.Count(o => o.IsCorrect) != 1)
                    Add("CORRECT_ANSWER_REQUIRED", $"{where}: chưa chọn đáp án đúng.", group.PartNo, group.GroupId);
                if (group.PartNo is not (1 or 6) && string.IsNullOrWhiteSpace(question.QuestionText))
                {
                    Add("QUESTION_TEXT_REQUIRED", $"{where}: thiếu nội dung câu hỏi.", group.PartNo, group.GroupId);
                }
            }
        }

        // Đếm theo số câu thực có trong từng Part; báo rõ câu nào còn thiếu.
        for (byte partNo = 1; partNo <= 7; partNo++)
        {
            var (first, last, _, _) = Parts[partNo - 1];
            var present = groups
                .Where(g => g.PartNo == partNo)
                .SelectMany(g => g.Questions)
                .Select(q => (int)q.QuestionNo)
                .ToHashSet();
            var missing = Enumerable.Range(first, last - first + 1).Where(n => !present.Contains(n)).ToList();
            if (missing.Count == 0)
                continue;
            Add(
                "PART_INCOMPLETE",
                $"Part {partNo} cần đủ {last - first + 1} câu ({first}–{last}), hiện có {last - first + 1 - missing.Count}. Còn thiếu câu {Ranges(missing)}.",
                partNo
            );
        }

        return issues;
    }

    private static string Range(IReadOnlyList<int> numbers) =>
        numbers[0] == numbers[^1] ? $"{numbers[0]}" : $"{numbers[0]}–{numbers[^1]}";

    // 32, 33, 34, 41 → "32–34, 41"
    private static string Ranges(IReadOnlyList<int> numbers)
    {
        var parts = new List<string>();
        for (var i = 0; i < numbers.Count; i++)
        {
            var start = numbers[i];
            while (i + 1 < numbers.Count && numbers[i + 1] == numbers[i] + 1)
                i++;
            parts.Add(start == numbers[i] ? $"{start}" : $"{start}–{numbers[i]}");
        }
        return string.Join(", ", parts);
    }
}
