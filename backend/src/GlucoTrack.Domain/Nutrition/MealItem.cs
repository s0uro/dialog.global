using GlucoTrack.Domain.Common;

namespace GlucoTrack.Domain.Nutrition;

/// <summary>
/// One food in a meal, with the nutrients the user entered (grams; energy in kcal). Only
/// carbohydrates are required; other nutrients are optional because they are often unknown.
/// </summary>
public sealed class MealItem
{
    public const int MaximumNameLength = 200;
    public const decimal MaximumGrams = 5000m;
    public const decimal MaximumEnergyKcal = 20000m;

    private MealItem(string name, decimal? amountGrams, decimal carbohydratesGrams, decimal? proteinGrams, decimal? fatGrams, decimal? energyKcal)
    {
        Name = name;
        AmountGrams = amountGrams;
        CarbohydratesGrams = carbohydratesGrams;
        ProteinGrams = proteinGrams;
        FatGrams = fatGrams;
        EnergyKcal = energyKcal;
    }

    // EF Core
    private MealItem()
    {
        Name = string.Empty;
    }

    public string Name { get; private set; }

    public decimal? AmountGrams { get; private set; }

    public decimal CarbohydratesGrams { get; private set; }

    public decimal? ProteinGrams { get; private set; }

    public decimal? FatGrams { get; private set; }

    public decimal? EnergyKcal { get; private set; }

    /// <exception cref="DomainException">A value is missing, negative or implausible.</exception>
    public static MealItem Create(string name, decimal? amountGrams, decimal carbohydratesGrams, decimal? proteinGrams, decimal? fatGrams, decimal? energyKcal)
    {
        if (string.IsNullOrWhiteSpace(name) || name.Trim().Length > MaximumNameLength)
        {
            throw new DomainException("meal.item_name_invalid", "Each food needs a name of up to 200 characters.");
        }

        static bool Grams(decimal? value) => value is null or (>= 0 and <= MaximumGrams);
        if (!Grams(amountGrams) || !Grams(carbohydratesGrams) || !Grams(proteinGrams) || !Grams(fatGrams)
            || energyKcal is < 0 or > MaximumEnergyKcal)
        {
            throw new DomainException("meal.item_nutrient_invalid", "Nutrient amounts must be between 0 and 5000 g (energy up to 20000 kcal).");
        }

        return new MealItem(name.Trim(), amountGrams, carbohydratesGrams, proteinGrams, fatGrams, energyKcal);
    }
}
