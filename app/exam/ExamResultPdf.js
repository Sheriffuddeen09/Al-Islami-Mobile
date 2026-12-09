
export default function ExamResultPDF({ result }) {
  if (!result) {
    return "<html><body><h2>Exam result unavailable</h2></body></html>";
  }

  const escapeHtml = (value) =>
    String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");

  const score = Number(result.score) || 0;
  const total = Number(result.total_questions) || 0;

  const percentage = total > 0 ? (score / total) * 100 : 0;

  const grade =
    percentage >= 75 ? "Excellent" :
    percentage >= 65 ? "Very Good" :
    percentage >= 50 ? "Good" :
    percentage >= 40 ? "Pass" : "Fail";

  const badgeCount =
    grade === "Excellent" ? 5 :
    grade === "Very Good" ? 3 :
    grade === "Good" ? 2 :
    grade === "Pass" ? 1 : 0;

  const gradeColor =
    grade === "Excellent" ? "#16a34a" :
    grade === "Very Good" ? "#2563eb" :
    grade === "Good" ? "#ca8a04" :
    grade === "Pass" ? "#9333ea" : "#dc2626";

  const student = result.student || {};
  const teacher = result.exam?.teacher || {};
  const questions = result.exam?.questions || [];
  const answers = result.answers || [];

  const studentName = [
    student.first_name,
    student.last_name,
  ].filter(Boolean).map(escapeHtml).join(" ");

  const teacherName = [
    teacher.first_name,
    teacher.last_name,
  ].filter(Boolean).map(escapeHtml).join(" ");

  const questionHtml = questions.map((q, index) => {
    const answer = answers.find(
      (a) => Number(a.question_id) === Number(q.id)
    );

    const correct = q.correct_answer?.toUpperCase();
    const chosen = answer?.selected_answer?.toUpperCase();

    const optionsHtml = ["A", "B", "C", "D"].map((opt) => {
      const isCorrect = correct === opt;
      const isChosen = chosen === opt;

      const className = isCorrect
        ? "option correct"
        : isChosen
          ? "option wrong"
          : "option";

      const indicator = isCorrect
        ? " ✓"
        : isChosen
          ? " ✗"
          : "";

      return `
        <div class="${className}">
          <strong>${opt}.</strong>
          ${escapeHtml(q[`option_${opt.toLowerCase()}`])}
          ${indicator}
        </div>
      `;
    }).join("");

    const correctHint =
      answer && chosen !== correct
        ? `
          <div class="correct-hint">
            Correct Answer: ${escapeHtml(correct)}
          </div>
        `
        : "";

    return `
      <div class="question-box">
        <div class="question">
          ${index + 1}. ${escapeHtml(q.question)}
        </div>

        ${optionsHtml}

        ${correctHint}
      </div>
    `;
  }).join("");

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />

        <title>Exam Result</title>

        <style>
          @page {
            size: A4;
            margin: 30px;
          }

          * {
            box-sizing: border-box;
          }

          body {
            font-family: Helvetica, Arial, sans-serif;
            font-size: 11px;
            color: #111827;
            line-height: 1.5;
          }

          .header {
            margin-bottom: 15px;
            border-bottom: 2px solid #0f766e;
            padding-bottom: 10px;
          }

          .title {
            font-size: 18px;
            font-weight: bold;
            color: #0f766e;
            margin-bottom: 8px;
          }

          .grade {
            font-size: 20px;
            font-weight: bold;
            color: ${gradeColor};
            margin: 5px 0;
          }

          .student {
            font-size: 14px;
            font-weight: bold;
            margin: 5px 0;
          }

          .badge {
            font-size: 11px;
            font-weight: bold;
            margin: 5px 0;
          }

          .score {
            font-size: 15px;
            font-weight: bold;
            margin: 5px 0;
          }

          .percentage {
            font-size: 14px;
            font-weight: bold;
            color: #0f766e;
          }

          .meta {
            margin-top: 8px;
            font-size: 11px;
          }

          .score-box {
            margin: 12px 0;
            padding: 12px;
            background: #f0fdfa;
            border-radius: 6px;
          }

          .score-box p {
            margin: 3px 0;
          }

          .question-box {
            margin-bottom: 12px;
            padding-bottom: 8px;
            border-bottom: 1px solid #ddd;
            page-break-inside: avoid;
          }

          .question {
            font-size: 12px;
            font-weight: bold;
            margin-bottom: 5px;
          }

          .option {
            margin-left: 10px;
            margin-top: 3px;
          }

          .correct {
            color: green;
            font-weight: bold;
          }

          .wrong {
            color: red;
            font-weight: bold;
          }

          .correct-hint {
            margin-left: 14px;
            margin-top: 5px;
            color: green;
            font-size: 10px;
            font-weight: bold;
          }

          .section-title {
            font-size: 14px;
            font-weight: bold;
            margin: 18px 0 10px;
          }
        </style>
      </head>

      <body>
        <div class="header">
          <div class="title">
            ${escapeHtml(result.exam?.title || "Examination")}
          </div>

          <div class="grade">
            ${grade} Result
          </div>

          <div class="student">
            ${studentName || "Student"}
          </div>

          <div class="badge">
            Earn: ${badgeCount} 🏅
          </div>

          <div class="score">
            Score: ${score} / ${total}
          </div>

          <div class="percentage">
            Percentage: ${percentage.toFixed(1)}%
          </div>

          <div class="meta">
            Teacher: ${teacherName || "Not specified"}
          </div>
        </div>

        <div class="score-box">
          <p><strong>Score:</strong> ${score} / ${total}</p>
          <p><strong>Percentage:</strong> ${percentage.toFixed(1)}%</p>
          <p><strong>Grade:</strong> ${grade}</p>
        </div>

        <div class="section-title">
          Questions and Answers
        </div>

        ${questionHtml || "<p>No questions available.</p>"}
      </body>
    </html>
  `;
}
