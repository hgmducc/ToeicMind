using System.Diagnostics;
using System.Globalization;

namespace ToeicMind.Services.Diagnostics;

// Đo thời gian từng bước, trả qua header Server-Timing
public class RequestTimings
{
    private readonly List<(string Name, double Ms)> _steps = [];

    public bool Any => _steps.Count > 0;
    public double TotalMs => _steps.Sum(s => s.Ms);

    public async Task<T> MeasureAsync<T>(string name, Func<Task<T>> step)
    {
        var start = Stopwatch.GetTimestamp();
        try
        {
            return await step();
        }
        finally
        {
            _steps.Add((name, Stopwatch.GetElapsedTime(start).TotalMilliseconds));
        }
    }

    public T Measure<T>(string name, Func<T> step)
    {
        var start = Stopwatch.GetTimestamp();
        try
        {
            return step();
        }
        finally
        {
            _steps.Add((name, Stopwatch.GetElapsedTime(start).TotalMilliseconds));
        }
    }

    public void Note(string name) => _steps.Add((name, 0));

    public string ToHeader() =>
        string.Join(", ", _steps.Select(s => $"{s.Name};dur={s.Ms.ToString("0.0", CultureInfo.InvariantCulture)}"));
}
