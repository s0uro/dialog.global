using GlucoTrack.Domain.Consents;
using GlucoTrack.Domain.Glucose;
using GlucoTrack.Domain.Nutrition;
using GlucoTrack.Domain.Profiles;
using GlucoTrack.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace GlucoTrack.Infrastructure.Persistence.Configurations;

// Every health record references its owner with ON DELETE CASCADE, so deleting an account
// deletes all of its data in the same transaction.

internal sealed class HealthProfileConfiguration : IEntityTypeConfiguration<HealthProfile>
{
    public void Configure(EntityTypeBuilder<HealthProfile> builder)
    {
        builder.ToTable("health_profiles");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).ValueGeneratedNever();
        builder.HasIndex(p => p.UserId).IsUnique();
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(p => p.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.Property(p => p.TargetLowMgPerDl).HasPrecision(6, 2);
        builder.Property(p => p.TargetHighMgPerDl).HasPrecision(6, 2);
        builder.Property(p => p.TimeZone).HasMaxLength(HealthProfile.MaximumTimeZoneLength).IsRequired();
    }
}

internal sealed class ConsentRecordConfiguration : IEntityTypeConfiguration<ConsentRecord>
{
    public void Configure(EntityTypeBuilder<ConsentRecord> builder)
    {
        builder.ToTable("consent_records");
        builder.HasKey(c => c.Id);
        builder.Property(c => c.Id).ValueGeneratedNever();
        builder.Property(c => c.Version).HasMaxLength(ConsentRecord.MaximumVersionLength).IsRequired();
        builder.HasIndex(c => new { c.UserId, c.Type, c.RecordedAtUtc });
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(c => c.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class GlucoseReadingConfiguration : IEntityTypeConfiguration<GlucoseReading>
{
    public void Configure(EntityTypeBuilder<GlucoseReading> builder)
    {
        builder.ToTable("glucose_readings", t =>
        {
            t.HasCheckConstraint("ck_glucose_readings_value_mg_per_dl", "value_mg_per_dl BETWEEN 9.99 AND 1000.01");
        });
        builder.HasKey(r => r.Id);
        builder.Property(r => r.Id).ValueGeneratedNever();
        builder.Property(r => r.Value).HasPrecision(9, 3);
        builder.Property(r => r.ValueMgPerDl).HasPrecision(12, 6);
        builder.Property(r => r.Note).HasMaxLength(GlucoseReading.MaximumNoteLength);
        builder.Ignore(r => r.Concentration);
        builder.HasIndex(r => new { r.UserId, r.MeasuredAtUtc }).IsDescending(false, true);
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(r => r.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class MealConfiguration : IEntityTypeConfiguration<Meal>
{
    public void Configure(EntityTypeBuilder<Meal> builder)
    {
        builder.ToTable("meals");
        builder.HasKey(m => m.Id);
        builder.Property(m => m.Id).ValueGeneratedNever();
        builder.Property(m => m.Note).HasMaxLength(Meal.MaximumNoteLength);
        builder.Ignore(m => m.TotalCarbohydratesGrams);
        builder.Ignore(m => m.TotalProteinGrams);
        builder.Ignore(m => m.TotalFatGrams);
        builder.Ignore(m => m.TotalEnergyKcal);
        builder.HasIndex(m => new { m.UserId, m.EatenAtUtc }).IsDescending(false, true);
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(m => m.UserId).OnDelete(DeleteBehavior.Cascade);

        builder.OwnsMany(m => m.Items, item =>
        {
            item.ToTable("meal_items");
            item.WithOwner().HasForeignKey("MealId");
            item.Property<int>("Id").ValueGeneratedOnAdd();
            item.HasKey("Id");
            item.Property(i => i.Name).HasMaxLength(MealItem.MaximumNameLength).IsRequired();
            item.Property(i => i.AmountGrams).HasPrecision(8, 2);
            item.Property(i => i.CarbohydratesGrams).HasPrecision(8, 2);
            item.Property(i => i.ProteinGrams).HasPrecision(8, 2);
            item.Property(i => i.FatGrams).HasPrecision(8, 2);
            item.Property(i => i.EnergyKcal).HasPrecision(8, 2);
        });
        builder.Navigation(m => m.Items).UsePropertyAccessMode(PropertyAccessMode.Field);
    }
}
