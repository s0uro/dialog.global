using GlucoTrack.Domain.Common;

namespace GlucoTrack.Domain.Nutrition;

/// <summary>A meal the user ate, with its foods. Totals are derived from the items.</summary>
public sealed class Meal : Entity, IUserOwned, IAuditable
{
    public const int MaximumItems = 50;
    public const int MaximumNoteLength = 500;

    private readonly List<MealItem> _items = [];

    private Meal(Guid userId, DateTimeOffset nowUtc)
    {
        UserId = userId;
        CreatedAtUtc = nowUtc;
    }

    // EF Core
    private Meal()
    {
    }

    public Guid UserId { get; private set; }

    public DateTimeOffset EatenAtUtc { get; private set; }

    public MealType Type { get; private set; }

    public string? Note { get; private set; }

    public IReadOnlyList<MealItem> Items => _items;

    public DateTimeOffset CreatedAtUtc { get; private set; }

    public DateTimeOffset? UpdatedAtUtc { get; private set; }

    public decimal TotalCarbohydratesGrams => _items.Sum(i => i.CarbohydratesGrams);

    /// <summary>Sum of the known values, or null when no item has the nutrient.</summary>
    public decimal? TotalProteinGrams => SumKnown(i => i.ProteinGrams);

    public decimal? TotalFatGrams => SumKnown(i => i.FatGrams);

    public decimal? TotalEnergyKcal => SumKnown(i => i.EnergyKcal);

    /// <exception cref="DomainException">The meal is invalid.</exception>
    public static Meal Log(Guid userId, DateTimeOffset eatenAt, MealType type, string? note, IReadOnlyCollection<MealItem> items, DateTimeOffset nowUtc)
    {
        if (userId == Guid.Empty)
        {
            throw new ArgumentException("A user identifier is required.", nameof(userId));
        }

        var meal = new Meal(userId, nowUtc);
        meal.Apply(eatenAt, type, note, items, nowUtc);
        return meal;
    }

    /// <exception cref="DomainException">The meal is invalid.</exception>
    public void Change(DateTimeOffset eatenAt, MealType type, string? note, IReadOnlyCollection<MealItem> items, DateTimeOffset nowUtc)
    {
        Apply(eatenAt, type, note, items, nowUtc);
        UpdatedAtUtc = nowUtc;
    }

    private void Apply(DateTimeOffset eatenAt, MealType type, string? note, IReadOnlyCollection<MealItem> items, DateTimeOffset nowUtc)
    {
        ArgumentNullException.ThrowIfNull(items);
        if (eatenAt > nowUtc + TimeSpan.FromMinutes(5))
        {
            throw new DomainException("meal.eaten_in_future", "A meal cannot be dated in the future.");
        }

        if (!Enum.IsDefined(type))
        {
            throw new DomainException("meal.type_invalid", "The meal type is not supported.");
        }

        if (items.Count is 0 or > MaximumItems)
        {
            throw new DomainException("meal.items_invalid", "A meal needs between 1 and 50 foods.");
        }

        var trimmed = string.IsNullOrWhiteSpace(note) ? null : note.Trim();
        if (trimmed is { Length: > MaximumNoteLength })
        {
            throw new DomainException("meal.note_too_long", "The note is too long.");
        }

        EatenAtUtc = eatenAt.ToUniversalTime();
        Type = type;
        Note = trimmed;
        _items.Clear();
        _items.AddRange(items);
    }

    private decimal? SumKnown(Func<MealItem, decimal?> selector)
    {
        var known = _items.Select(selector).Where(v => v.HasValue).Select(v => v!.Value).ToList();
        return known.Count == 0 ? null : known.Sum();
    }
}
