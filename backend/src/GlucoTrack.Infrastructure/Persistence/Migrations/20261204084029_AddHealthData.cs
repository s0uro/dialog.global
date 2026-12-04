using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace GlucoTrack.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddHealthData : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "consent_records",
                schema: "glucotrack",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    type = table.Column<int>(type: "integer", nullable: false),
                    version = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    granted = table.Column<bool>(type: "boolean", nullable: false),
                    recorded_at_utc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_consent_records", x => x.id);
                    table.ForeignKey(
                        name: "fk_consent_records_users_user_id",
                        column: x => x.user_id,
                        principalSchema: "glucotrack",
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "glucose_readings",
                schema: "glucotrack",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    value = table.Column<decimal>(type: "numeric(9,3)", precision: 9, scale: 3, nullable: false),
                    unit = table.Column<int>(type: "integer", nullable: false),
                    value_mg_per_dl = table.Column<decimal>(type: "numeric(12,6)", precision: 12, scale: 6, nullable: false),
                    measured_at_utc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    source = table.Column<int>(type: "integer", nullable: false),
                    context = table.Column<int>(type: "integer", nullable: false),
                    note = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    created_at_utc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at_utc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_glucose_readings", x => x.id);
                    table.CheckConstraint("ck_glucose_readings_value_mg_per_dl", "value_mg_per_dl BETWEEN 9.99 AND 1000.01");
                    table.ForeignKey(
                        name: "fk_glucose_readings_users_user_id",
                        column: x => x.user_id,
                        principalSchema: "glucotrack",
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "health_profiles",
                schema: "glucotrack",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    diabetes_type = table.Column<int>(type: "integer", nullable: true),
                    diagnosis_year = table.Column<int>(type: "integer", nullable: true),
                    birth_year = table.Column<int>(type: "integer", nullable: true),
                    uses_insulin = table.Column<bool>(type: "boolean", nullable: false),
                    uses_glucose_monitor = table.Column<bool>(type: "boolean", nullable: false),
                    glucose_unit = table.Column<int>(type: "integer", nullable: false),
                    target_low_mg_per_dl = table.Column<decimal>(type: "numeric(6,2)", precision: 6, scale: 2, nullable: false),
                    target_high_mg_per_dl = table.Column<decimal>(type: "numeric(6,2)", precision: 6, scale: 2, nullable: false),
                    time_zone = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    created_at_utc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at_utc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_health_profiles", x => x.id);
                    table.ForeignKey(
                        name: "fk_health_profiles_users_user_id",
                        column: x => x.user_id,
                        principalSchema: "glucotrack",
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "meals",
                schema: "glucotrack",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    eaten_at_utc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    type = table.Column<int>(type: "integer", nullable: false),
                    note = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    created_at_utc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at_utc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_meals", x => x.id);
                    table.ForeignKey(
                        name: "fk_meals_users_user_id",
                        column: x => x.user_id,
                        principalSchema: "glucotrack",
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "meal_items",
                schema: "glucotrack",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    amount_grams = table.Column<decimal>(type: "numeric(8,2)", precision: 8, scale: 2, nullable: true),
                    carbohydrates_grams = table.Column<decimal>(type: "numeric(8,2)", precision: 8, scale: 2, nullable: false),
                    protein_grams = table.Column<decimal>(type: "numeric(8,2)", precision: 8, scale: 2, nullable: true),
                    fat_grams = table.Column<decimal>(type: "numeric(8,2)", precision: 8, scale: 2, nullable: true),
                    energy_kcal = table.Column<decimal>(type: "numeric(8,2)", precision: 8, scale: 2, nullable: true),
                    meal_id = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_meal_items", x => x.id);
                    table.ForeignKey(
                        name: "fk_meal_items_meals_meal_id",
                        column: x => x.meal_id,
                        principalSchema: "glucotrack",
                        principalTable: "meals",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_consent_records_user_id_type_recorded_at_utc",
                schema: "glucotrack",
                table: "consent_records",
                columns: new[] { "user_id", "type", "recorded_at_utc" });

            migrationBuilder.CreateIndex(
                name: "ix_glucose_readings_user_id_measured_at_utc",
                schema: "glucotrack",
                table: "glucose_readings",
                columns: new[] { "user_id", "measured_at_utc" },
                descending: new[] { false, true });

            migrationBuilder.CreateIndex(
                name: "ix_health_profiles_user_id",
                schema: "glucotrack",
                table: "health_profiles",
                column: "user_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_meal_items_meal_id",
                schema: "glucotrack",
                table: "meal_items",
                column: "meal_id");

            migrationBuilder.CreateIndex(
                name: "ix_meals_user_id_eaten_at_utc",
                schema: "glucotrack",
                table: "meals",
                columns: new[] { "user_id", "eaten_at_utc" },
                descending: new[] { false, true });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "consent_records",
                schema: "glucotrack");

            migrationBuilder.DropTable(
                name: "glucose_readings",
                schema: "glucotrack");

            migrationBuilder.DropTable(
                name: "health_profiles",
                schema: "glucotrack");

            migrationBuilder.DropTable(
                name: "meal_items",
                schema: "glucotrack");

            migrationBuilder.DropTable(
                name: "meals",
                schema: "glucotrack");
        }
    }
}
