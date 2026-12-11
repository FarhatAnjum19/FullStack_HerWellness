// Supplies the mood labels and emoji used by the daily check-in.
const moods = [
  { label: 'Happy', emoji: '😊' },
  { label: 'Calm', emoji: '😌' },
  { label: 'Relaxed', emoji: '🌿' },
  { label: 'Energetic', emoji: '✨' },
  { label: 'Neutral', emoji: '🌤️' },
  { label: 'Sad', emoji: '🌧️' },
  { label: 'Anxious', emoji: '🫧' },
  { label: 'Stressed', emoji: '🌪️' },
  { label: 'Irritated', emoji: '🌶️' },
  { label: 'Angry', emoji: '🔥' },
  { label: 'Overwhelmed', emoji: '🌊' },
  { label: 'Low mood', emoji: '🌙' },
]

export const moodOptions = moods

// Groups the selectable symptoms by type for the check-in form.
export const symptomGroups = [
  {
    label: 'Physical symptoms',
    symptoms: ['Headache', 'Abdominal cramps', 'Bloating', 'Breast tenderness', 'Back pain', 'Fatigue', 'Acne', 'Nausea', 'Body pain', 'Sleep problems'],
  },
  {
    label: 'Emotional symptoms',
    symptoms: ['Anxiety', 'Irritability', 'Stress', 'Sadness', 'Mood swings', 'Low motivation', 'Difficulty concentrating'],
  },
  {
    label: 'Other symptoms',
    symptoms: ['Food cravings', 'Increased appetite', 'Reduced appetite', 'Sugar cravings', 'Difficulty sleeping'],
  },
]

export default moods
