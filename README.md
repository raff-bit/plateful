# Plateful

Calorie tracking where you just write what you ate. Type "2 eggs and a slice of toast" and Plateful turns it into foods, grams and calories, using real nutrition tables instead of guesses.

> Personal project, in active development.

<p>
  <img src="assets/readme/today.jpg" width="260" alt="Today: a dial with the calories left, the three macros and the day's meals">
  <img src="assets/readme/confirm.jpg" width="260" alt="Reviewing a meal: items, grams and source, with the dial previewing the day">
  <img src="assets/readme/progress.jpg" width="260" alt="Progress: calories per day and weight over time">
</p>

## How it works

1. You describe a meal in free text (Portuguese).
2. A Supabase Edge Function asks an LLM (Google Gemini) to split it into food items and estimated grams, returned as validated JSON.
3. Each item is matched against the Portuguese food composition table (INSA), with USDA FoodData Central as a fallback.
4. You review and adjust the items, then the meal is saved in a single database transaction.

The LLM never provides nutrition values: it only interprets the text. Every number comes from a real database.

## Features

- Email and password login, with row-level security so each user only sees their own data
- Meal logging from free text, with editable items before saving
- One dashboard for the day: a dial with the calories left, a segment per meal, and the macros
- Live preview: the dial shows where the day would land while you adjust the grams
- One tap to repeat what you usually eat at that hour, and undo for anything you log or delete
- Manual entry (values per 100 g) when a food isn't found
- Server-side retry and clear error messages when the LLM is slow or fails
- The last 50 days one swipe away, weight tracking with a chart, several reminders a day and CSV export
- LLM evaluation: a hand-run script that scores the model on a list of meal phrases
- Installable Android app (APK), so it runs on the phone without Expo Go or a dev server

## Tech stack

- **App:** Expo (React Native), Expo Router, Reanimated, TypeScript
- **Backend:** Supabase (Postgres, Auth, row-level security, Edge Functions on Deno)
- **LLM:** Google Gemini
- **Nutrition data:** INSA food composition table, USDA FoodData Central
- **Tests:** Jest
- **Android build:** EAS Build

## Running locally

1. Create a Supabase project and apply the migrations in `supabase/migrations`.
2. Copy `.env.example` to `.env` and fill in your project URL and publishable key.
3. Set the Edge Function secrets `GEMINI_API_KEY` and `USDA_API_KEY`, then deploy `supabase/functions/interpret`.
4. Install and start: `npm install` and `npx expo start`.

The INSA table is not included in this repository. To use it, download it from INSA and import it with:

```
node --env-file=<.env> scripts/import-insa.ts <file.xlsx>
```

The `.env` used here needs `SUPABASE_URL` and `SUPABASE_SECRET_KEY`.

Tests and type checking: `npm test` and `npm run typecheck`.

LLM evaluation: `npm run eval:llm`. It calls the real services, so it is not part of the tests. It reads `GEMINI_API_KEY`, `USDA_API_KEY`, `SUPABASE_URL` and `SUPABASE_SECRET_KEY` from `../plateful-data/.env`, outside the repository.

## Data sources

Instituto Nacional de Saúde Doutor Ricardo Jorge, I. P.- INSA. Tabela da Composição de Alimentos, v 7.1 [base de dados online]. Lisboa. 2026, [consult. 2026-12-05]. Disponível em: https://portfir.insa.min-saude.pt/pt/

The INSA table is free to use, with this citation.

Nutrition data also from USDA FoodData Central.

## License

[MIT](LICENSE)
