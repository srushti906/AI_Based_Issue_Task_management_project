const { generateAIResponse } = require("../services/ai.service");
const Task=require("../models/Task");
const Issue=require("../models/Issue");
const { loadModel, getEmbedding } = require("../utils/embedding");
const mongoose = require("mongoose");
const PDFDocument = require("pdfkit");
const { generateBarChart } = require("../utils/chart.util");
const sprintPlans = {}; // temporary in-memory store
const Project=require("../models/Project");

exports.autoSummary = async (req, res) => {

  try {
    const { description } = req.body;

    const prompt = `
    Analyze the following issue description and provide:
    1. Short Summary (2 lines)
    2. Key Points (bullet points)

    Issue:
    ${description}
    `;

    const result = await generateAIResponse(prompt);

    res.json({ result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.autoTags = async (req, res) => {
  try {
    const { description } = req.body;

    const prompt = `
    Based on the issue description, suggest:
    - Category (Bug / Feature / UI / Backend / Database)
    - Priority (Low / Medium / High / Critical)

    Issue:
    ${description}

    Respond in JSON format.
    `;

    const result = await generateAIResponse(prompt);

    res.json({ result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.taskBreakdown = async (req, res) => {
  try {
    const { task } = req.body;

    const prompt = `
    Break down the following software task into smaller subtasks:

    Task:
    ${task}

    Provide clear bullet points.
    `;

    const result = await generateAIResponse(prompt);

    res.json({ result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


exports.generateProjectReport = async (req, res) => {
  try {
    const { projectId } = req.body;

    // 1️⃣ Fetch project data
    const tasks = await Task.find({
      projectId: new mongoose.Types.ObjectId(projectId),
      isDeleted: false
    });
    const issues = await Issue.find({
      projectId: new mongoose.Types.ObjectId(projectId),
      isDeleted: false
    });
//     console.log("Incoming projectId:", projectId);
// console.log("Tasks found:", tasks.length);

    // 2️⃣ Task calculations
    const totalTasks = tasks.length;
    const normalize = (s) => s?.toUpperCase();

      const completedTasks = tasks.filter(
        t => normalize(t.status) === "COMPLETED"
      ).length;

      const inProgressTasks = tasks.filter(
        t => normalize(t.status) === "IN_PROGRESS"
      ).length;

      const blockedTasks = tasks.filter(
        t => normalize(t.status) === "BLOCKED"
      ).length;
    const overdueTasks = tasks.filter(t =>
      t.dueDate && new Date(t.dueDate) < new Date() && t.status !== "COMPLETED"
    ).length;
      const reviewTasks = tasks.filter(
    t => normalize(t.status) === "REVIEW"
  ).length;

    const completionRate = totalTasks
      ? ((completedTasks / totalTasks) * 100).toFixed(1)
      : 0;

    // 3️⃣ Issue calculations
    const totalIssues = issues.length;

    const highSeverityIssues = issues.filter(
      i => i.severity === "HIGH" || i.severity === "CRITICAL"
    ).length;

    const openIssues = issues.filter(i => i.status === "OPEN").length;

    console.log({
      totalTasks,
      completedTasks,
      blockedTasks,
      statuses: tasks.map(t => t.status)
    });
    // 4️⃣ Build AI prompt
        const prompt = `
            Analyze this project data and respond STRICTLY in JSON format:

            {
            "overallHealth": "Good | Moderate Risk | High Risk",
            "completionRate": "number only",
            "riskLevel": "Low | Medium | High",
            "keyInsights": ["point 1", "point 2", "point 3"],
            "summary": "short professional paragraph"
            }

            Project Data:
            - Total Tasks: ${totalTasks}
            - Completed Tasks: ${completedTasks}
            - High Severity Issues: ${highSeverityIssues}
            - Blocked Tasks: ${blockedTasks}
            - Tasks In Review: ${reviewTasks}
            - Overdue Tasks: ${overdueTasks}
            - In Progress Tasks: ${inProgressTasks}
            - Open Issues: ${openIssues}
            - Total Issues: ${totalIssues}

            STRICT RULES (VERY IMPORTANT):
          - If High Severity Issues > 0 → riskLevel MUST be "High"
          - If Blocked Tasks > 0 → mention delays in insights
          - If Completed Tasks = 0 → do NOT say "Good health"
          - If Overdue Tasks > 0 → riskLevel MUST be at least "Medium"
          - Ensure overallHealth matches riskLevel:
              - Low → Good
              - Medium → Moderate Risk
              - High → High Risk
          - NEVER say "no issues" if any issue count > 0
          - Be logically consistent across all fields
          - If High Severity Issues > 0 → mention critical issues in insights
          - If tasks are unassigned → mention resource allocation problem
          - If blocked tasks > 0 → mention workflow bottleneck
          - Use the provided completion rate. Do NOT recalculate.
          - If many tasks are in REVIEW → mention approval/testing bottleneck
          - REVIEW tasks are not completed yet

          Return ONLY JSON. No explanation.
            `;

    const result = await generateAIResponse(prompt);

    // res.json({ report: result });
    const clean = result.replace(/```json|```/g, "").trim();
        const parsed = JSON.parse(clean);

        res.json(parsed);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to generate project report" });
  }
};


exports.downloadEnterpriseReport = async (req, res) => {
  try {
    const { projectId } = req.body;

    const tasks = await Task.find({ projectId, isDeleted: false });
    const issues = await Issue.find({ projectId, isDeleted: false });

    const normalize = (s) => s?.toUpperCase();

    // ================= METRICS =================
    const totalTasks = tasks.length;

    const completedTasks = tasks.filter(t => normalize(t.status) === "COMPLETED").length;
    const inProgressTasks = tasks.filter(t => normalize(t.status) === "IN_PROGRESS").length;
    const reviewTasks = tasks.filter(t => normalize(t.status) === "REVIEW").length;
    const blockedTasks = tasks.filter(t => normalize(t.status) === "BLOCKED").length;
    const todoTasks = tasks.filter(t => normalize(t.status) === "TODO").length;

    const overdueTasks = tasks.filter(
      t => t.dueDate && new Date(t.dueDate) < new Date() && normalize(t.status) !== "COMPLETED"
    ).length;

    const completionRate = totalTasks
      ? ((completedTasks / totalTasks) * 100).toFixed(1)
      : 0;

    const highSeverityIssues = issues.filter(
      i => i.severity === "HIGH" || i.severity === "CRITICAL"
    ).length;

    // ================= CHART =================
    const statusCounts = {
      TODO: todoTasks,
      IN_PROGRESS: inProgressTasks,
      REVIEW: reviewTasks,
      COMPLETED: completedTasks,
      BLOCKED: blockedTasks
    };

    const chartBuffer = await generateBarChart(
      Object.keys(statusCounts),
      Object.values(statusCounts),
      "Task Status Distribution"
    );

    // ================= AI FORECAST =================
    const forecastPrompt = `
You are a strict JSON generator.

Return ONLY valid JSON.

{
  "estimatedCompletionDays": number,
  "delayRisk": "Low|Medium|High",
  "recommendation": ["point1","point2","point3"]
}

Project Data:
- Completion Rate: ${completionRate}%
- Remaining Tasks: ${totalTasks - completedTasks}

Rules:
- If remaining tasks = 0 → estimatedCompletionDays = 0
- If completionRate < 30 → delayRisk = "High"
- If completionRate between 30-70 → delayRisk = "Medium"
- If completionRate > 70 → delayRisk = "Low"
`;

    const forecastRaw = await generateAIResponse(forecastPrompt);

    let forecast;

    try {
      const jsonMatch = forecastRaw.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error("No JSON");
      forecast = JSON.parse(jsonMatch[0]);
    } catch (err) {
      forecast = {
        estimatedCompletionDays: 0,
        delayRisk: "Medium",
        recommendation: ["Review project manually"]
      };
    }

    // ================= PDF =================
    const doc = new PDFDocument({ margin: 50 });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "attachment; filename=enterprise-project-report.pdf");

    doc.pipe(res);

    // ===== HEADER =====
    doc
      .fillColor("#2c3e50")
      .fontSize(24)
      .text("Enterprise Project Report", { align: "center" });

    doc.moveDown(0.5);

    doc
      .fillColor("#7f8c8d")
      .fontSize(10)
      .text(`Generated on: ${new Date().toLocaleString()}`, { align: "center" });

    doc.moveDown(2);

    // ===== SUMMARY BOX =====
    doc.roundedRect(50, doc.y, 500, 140, 8).stroke("#dcdcdc");

    doc
      .fillColor("#34495e")
      .fontSize(16)
      .text("Project Summary", 60, doc.y + 10);

    doc.moveDown(0.5);

    doc.fillColor("#000").fontSize(12);

    doc.text(`Total Tasks: ${totalTasks}`, 60);
    doc.text(`Completed: ${completedTasks}`);
    doc.text(`In Progress: ${inProgressTasks}`);
    doc.text(`In Review: ${reviewTasks}`);
    doc.text(`Blocked: ${blockedTasks}`);
    doc.text(`Overdue: ${overdueTasks}`);

    doc.moveDown(0.5);

    doc.font("Helvetica-Bold").text("Completion Rate:");
    doc.font("Helvetica").text(`${completionRate}%`);

    doc.moveDown(2);

    // ===== RISK SECTION =====
    doc.fillColor("#c0392b").fontSize(16).text("Risk Indicators");
    doc.moveDown(0.5);

    doc.fillColor("#000").fontSize(12);
    doc.text(`High Severity Issues: ${highSeverityIssues}`);
    doc.text(`Blocked Tasks: ${blockedTasks}`);
    doc.text(`Overdue Tasks: ${overdueTasks}`);

    doc.moveDown();

    // ===== FORECAST =====
    doc.fillColor("#2980b9").fontSize(16).text("AI Forecast");
    doc.moveDown(0.5);

    const riskColor =
      forecast.delayRisk === "High"
        ? "#e74c3c"
        : forecast.delayRisk === "Medium"
        ? "#f39c12"
        : "#2ecc71";

    doc.fillColor("#000").fontSize(12);
    doc.text(`Estimated Completion Days: ${forecast.estimatedCompletionDays}`);

    doc.fillColor(riskColor).text(`Delay Risk: ${forecast.delayRisk}`);
    doc.fillColor("#000");

    doc.moveDown();

    // ===== RECOMMENDATIONS =====
    doc.fillColor("#27ae60").fontSize(16).text("AI Recommendations");
    doc.moveDown(0.5);

    doc.fillColor("#000").fontSize(12);

    forecast.recommendation.forEach((rec, i) => {
      doc.text(`${i + 1}. ${rec}`);
    });

    doc.moveDown(1.5);

    // ===== CHART =====
    doc.fillColor("#2c3e50").fontSize(16).text("Task Distribution");
    doc.moveDown();

    doc.image(chartBuffer, {
      fit: [450, 250],
      align: "center"
    });

    doc.moveDown();

    // ===== FOOTER =====
    doc
      .fontSize(10)
      .fillColor("#7f8c8d")
      .text("Generated by AI Project Analytics System", {
        align: "center"
      });

    doc.end();

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "PDF generation failed" });
  }
};

exports.estimateTask = async (req, res) => {
  try {

    const { description } = req.body;

    if (!description) {
      return res.status(400).json({ msg: "Task description required" });
    }

    const prompt = `
You are an experienced software project manager.

Analyze this task and estimate:

1. Estimated development hours
2. Difficulty level (Low, Medium, High)
3. Recommended developer role (JUNIOR_DEV, SENIOR_DEV, TECH_LEAD)

Task:
${description}

Return ONLY valid JSON like this:

{
 "estimatedHours": 8,
 "difficulty": "Medium",
 "recommendedRole": "SENIOR_DEV"
}
`;

    const aiText = await generateAIResponse(prompt);

    let parsed;

    try {
      parsed = JSON.parse(aiText);
    } catch (err) {
      return res.status(500).json({
        msg: "AI returned invalid format",
        raw: aiText
      });
    }

    res.json(parsed);

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "AI estimation failed" });
  }
};


exports.analyzeIssue = async (req, res) => {

  try {

    const { title, description,environment, stepsToReproduce  } = req.body;

    if (!title && !description) {
      return res.status(400).json({ msg: "Issue content required" });
    }

    const prompt = `
You are a senior QA engineer and debugging expert.

Analyze the following issue report and respond strictly in JSON.

Predict:

1. Short professional title
2. Issue type (BUG, FEATURE, IMPROVEMENT)
3. Severity (LOW, MEDIUM, HIGH, CRITICAL)
4. Priority (LOW, MEDIUM, HIGH, CRITICAL)
5. Possible root cause(2-4 possiblities)
6. Likely affected module
7. Improved professional description

Return ONLY JSON:

{
 "title": "",
 "type": "",
 "severity": "",
 "priority": "",
 "rootCauses": [
   "",
   "",
   ""
 ],
 "module": "",
 "description": ""
}

Issue title:
${title || ""}

Issue description:
${description || ""}

Environment:
${environment|| ""}

Steps to reproduce:
${stepsToReproduce|| ""}
`;

    const aiText = await generateAIResponse(prompt);

    const cleaned = aiText
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    let parsed;

    try {
      parsed = JSON.parse(cleaned);
    } catch (err) {
      return res.status(500).json({
        msg: "AI response invalid",
        raw: aiText
      });
    }

    res.json(parsed);

  } catch (err) {

    console.error(err);
    res.status(500).json({ msg: "AI analysis failed" });

  }

};

exports.generateSubtasks = async (req, res) => {

  try {

    const { title, description } = req.body;

    if (!title) {
      return res.status(400).json({ msg: "Task title required" });
    }

    const prompt = `
    You are a senior software architect.

    Break the following task into logical subtasks.

    Task:
    ${title}

    Description:
    ${description || ""}

    Return ONLY JSON:

    {
    "subtasks": [
      "subtask 1",
      "subtask 2",
      "subtask 3",
      "subtask 4",
      "subtask 5"
    ]
    }
    `;

    const aiText = await generateAIResponse(prompt);

    const cleaned = aiText
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    let parsed;

    try {
      parsed = JSON.parse(cleaned);
    } catch (err) {
      return res.status(500).json({
        msg: "AI response invalid",
        raw: aiText
      });
    }

    res.json(parsed);

  } catch (err) {

    console.error(err);
    res.status(500).json({ msg: "AI subtask generation failed" });

  }

};

exports.generateSprintPlan = async (req, res) => {
  try {

    const { projectId } = req.body;

    const Project = require("../models/Project");
    const Task = require("../models/Task");
    const User = require("../models/User");

    const project = await Project.findById(projectId)
      .populate("members", "name role");

    if (!project)
      return res.status(404).json({ msg: "Project not found" });

    const tasks = await Task.find({
      projectId,
      isDeleted: false,
      status: { $ne: "COMPLETED" }
    });

    const prompt = `
You are a senior agile sprint planner.

Distribute the following tasks among developers based on:
- developer role
- priority
- estimated hours

IMPORTANT RULES:
- Use ONLY developer NAMES, not roles
- Do NOT return role names like JUNIOR_DEV or SENIOR_DEV
- Distribute tasks evenly across ALL developers
- Every developer MUST get at least 1 task (if tasks are enough)
- Do NOT overload a single developer
- Balance total estimated hours across developers
- Assign complex/high priority tasks to Senior/Tech Lead
- Assign medium tasks to Mid-level roles
- Assign simple/low priority tasks to Junior Dev
- Ensure no developer has significantly more workload than others
- Use roles ONLY for decision making
- Output MUST contain ONLY developer names
- Do NOT output role names
Return ONLY JSON.

Members:
${project.members
  .filter(m =>
    ["JUNIOR_DEV", "SENIOR_DEV", "TECH_LEAD"].includes(m.role)
  )
  .map(m => m.name)
  .join("\n")}

Roles:
${project.members
  .filter(m =>
    ["JUNIOR_DEV", "SENIOR_DEV", "TECH_LEAD"].includes(m.role)
  )
  .map(m => `${m.name} → ${m.role}`)
  .join("\n")}

Tasks:
${tasks.map(t => `${t.title} | priority:${t.priority} | hours:${t.estimatedHours || 4}`).join("\n")}

Format:

{
 "plan":[
  {
   "developer":"name",
   "tasks":["task1","task2"]
  }
 ]
}
`;

    const aiText = await generateAIResponse(prompt);

    const cleaned = aiText
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    const parsed = JSON.parse(cleaned);
    // sprintPlans[projectId] = parsed.plan;
    // res.json(parsed);
    const merged = {};

      parsed.plan.forEach(item => {

        if (!merged[item.developer]) {
          merged[item.developer] = [];
        }

        merged[item.developer].push(...item.tasks);

      });

      const finalPlan = Object.keys(merged).map(dev => ({
        developer: dev,
        tasks: merged[dev]
      }));
      sprintPlans[projectId] =finalPlan;
      res.json({ plan: finalPlan });

  } catch (err) {

    console.error(err);
    res.status(500).json({ msg: "AI sprint planning failed" });

  }
};

// exports.autoAssignTasks = async (req, res) => {
//   try {

//     const { projectId } = req.body;

//     const Project = require("../models/Project");
//     const Task = require("../models/Task");

//     const project = await Project.findById(projectId)
//       .populate("members", "name role");

//     if (!project)
//       return res.status(404).json({ msg: "Project not found" });

//     const tasks = await Task.find({
//       projectId,
//       isDeleted: false,
//       assignedTo: null
//     });

//     const prompt = `
// You are an agile team manager.

// Assign the following tasks to developers based on:
// - developer role
// - task priority
// - estimated hours

// Developers:
// ${project.members.map(m => `${m.name} (${m.role})`).join("\n")}

// Tasks:
// ${tasks.map(t => `${t._id} | ${t.title} | priority:${t.priority}`).join("\n")}

// Return JSON:

// {
//  "assignments":[
//    {
//     "taskId":"",
//     "developer":"name"
//    }
//  ]
// }
// `;

//     const aiText = await generateAIResponse(prompt);

//     // const cleaned = aiText
//     //   .replace(/```json/g, "")
//     //   .replace(/```/g, "")
//     //   .trim();

//     // const parsed = JSON.parse(cleaned);
//     const jsonMatch = aiText.match(/\{[\s\S]*\}/);

//     if (!jsonMatch) {
//       return res.status(500).json({
//         msg: "AI did not return valid JSON",
//         raw: aiText
//       });
//     }

//     const parsed = JSON.parse(jsonMatch[0]);

//     const assignments = parsed.assignments || [];

//     for (let a of assignments) {

//       const dev = project.members.find(m => m.name === a.developer);

//       if (!dev) continue;

//       await Task.findByIdAndUpdate(
//         a.taskId,
//         { assignedTo: dev._id }
//       );

//     }

//     res.json({
//       msg: "Tasks assigned successfully",
//       assignments
//     });

//   } catch (err) {

//     console.error(err);
//     res.status(500).json({ msg: "AI assignment failed" });

//   }
// };
exports.autoAssignTasks = async (req, res) => {
  try {

  const { projectId } = req.body;

  const project = await Project.findById(projectId)
    .populate("members", "name role");

  if (!project)
    return res.status(404).json({ msg: "Project not found" });

  // ✅ GET STORED PLAN
  const plan = sprintPlans[projectId];

  if (!plan) {
    return res.status(400).json({
      msg: "No sprint plan found. Generate plan first."
    });
  }

  // get tasks
  const tasks = await Task.find({
    projectId,
    isDeleted: false
  });

  const assignments = [];
//   console.log("PLAN:", plan);
// console.log("MEMBERS:", project.members.map(m => m.name));
// console.log("TASKS:", tasks.map(t => t.title));
  for (let item of plan) {

    
    const normalize = str =>
  str.replace(/_/g, " ").toLowerCase().trim();


    const dev = project.members.find(
    m =>
      normalize(m.name).includes(normalize(item.developer)) ||
      normalize(item.developer).includes(normalize(m.name))
  );

    if (!dev) continue;

    for (let taskTitle of item.tasks) {

      const task = tasks.find(
        t => t.title === taskTitle
      );

      if (!task || task.assignedTo) continue;

      await Task.findByIdAndUpdate(task._id, {
        assignedTo: dev._id
      });

      assignments.push({
        taskId: task._id,
        developer: item.developer
      });

    }
  }

  res.json({
    msg: "Tasks assigned from sprint plan",
    assignments
  });

  } catch (err) {

    console.error(err);
    res.status(500).json({ msg: "AI assignment failed" });

  }
};

exports.predictProjectRisk = async (req, res) => {

  try {

    const { projectId } = req.body;

    const Project = require("../models/Project");
    const Task = require("../models/Task");
    const Issue = require("../models/Issue");

    const project = await Project.findById(projectId);

    const tasks = await Task.find({ projectId });
    const issues = await Issue.find({ projectId });

    const prompt = `
You are a senior project risk analyst.

Analyze project risk.

Project deadline:
${project.deadline}

Tasks:
${tasks.map(t => `${t.title} | status:${t.status} | priority:${t.priority}`).join("\n")}

Issues:
${issues.map(i => `${i.title} | severity:${i.severity}`).join("\n")}

Return JSON:

{
 "riskLevel":"LOW or MEDIUM or HIGH",
 "reason":"short explanation"
}
`;

    const aiText = await generateAIResponse(prompt);

    const cleaned = aiText
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    const parsed = JSON.parse(cleaned);

    res.json(parsed);

  } catch (err) {

    console.error(err);
    res.status(500).json({ msg: "Risk prediction failed" });

  }

};

// exports.detectDuplicateIssue = async (req, res) => {
//   try {

//     const { title, description, projectId } = req.body;

//     const issues = await Issue.find({
//       projectId,
//       isDeleted: false
//     })
//     .select("title description")
//     .limit(30); // limit to avoid huge prompt

//     const issueList = issues.map(i =>
//       `ID:${i._id} | Title:${i.title} | Description:${i.description}`
//     ).join("\n");

//     const prompt = `
// You are a software QA assistant.

// Determine if the new issue is similar to any existing issues.

// NEW ISSUE:
// Title: ${title}
// Description: ${description}

// EXISTING ISSUES:
// ${issueList}

// Return ONLY JSON:

// {
//  "duplicates": [
//    {
//      "issueId": "",
//      "reason": ""
//    }
//  ]
// }

// If no duplicates exist return:

// {
//  "duplicates": []
// }
// `;

//     const aiText = await generateAIResponse(prompt);

//     const cleaned = aiText.replace(/```json|```/g, "").trim();

//     const parsed = JSON.parse(cleaned);

//     res.json(parsed);

//   } catch (err) {

//     console.error(err);
//     res.status(500).json({ msg: "Duplicate detection failed" });

//   }
// };




// cosine similarity

const cosineSimilarity = (a, b) => {
  let dot = 0, normA = 0, normB = 0;

  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
};

exports.detectDuplicateIssue = async (req, res) => {
  try {
    await loadModel();

    const { title, description, projectId } = req.body;

    if (!title && !description) {
      return res.json({ duplicates: [] });
    }

    const newText = title + " " + description;

    const issues = await Issue.find({ projectId });

    if (!issues.length) {
      return res.json({ duplicates: [] });
    }

    const newEmbedding = await getEmbedding(newText);

    let duplicates = [];

    for (let issue of issues) {
      const text = issue.title + " " + issue.description;

      const embedding = await getEmbedding(text);

      const similarity = cosineSimilarity(newEmbedding, embedding);

      if (similarity > 0.6) {
        duplicates.push({
          issueId: issue._id,
          title: issue.title,
          similarity,
        });
      }
    }

    res.json({ duplicates });

  } catch (err) {
    res.status(500).json({ msg: "ML duplicate detection failed" });
  }
};

exports.getSimilarIssues = async (req, res) => {

  try {

    const { issueId } = req.params;

    const issue = await Issue.findById(issueId);

    if (!issue) {
      return res.status(404).json({ msg: "Issue not found" });
    }

    const baseWords = issue.title
      .toLowerCase()
      .split(" ")
      .filter(w => w.length > 3); // ignore small words

    const issues = await Issue.find({
      projectId: issue.projectId,
      _id: { $ne: issueId }
    }).select("title");

    const scored = issues.map(i => {

      const words = i.title.toLowerCase().split(" ");

      const matches = words.filter(w => baseWords.includes(w)).length;

      const score = matches / baseWords.length;

      return {
        _id: i._id,
        title: i.title,
        similarity: score
      };

    });

    const similar = scored
      .filter(i => i.similarity > 0)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 5);

    res.json({
      issues: similar
    });

  } catch (err) {

    console.error(err);
    res.status(500).json({ msg: "Failed to fetch similar issues" });

  }

};


exports.getIssueFixSuggestion = async (req, res) => {
  try {

    const { issueId, title, description, stepsToReproduce, environment } = req.body;

    const issue = await Issue.findById(issueId);

    if (!issue) {
      return res.status(404).json({ msg: "Issue not found" });
    }

    // Return stored suggestion if it already exists
   if (
  issue.aiSuggestion &&
  issue.aiSuggestion.rootCause &&
  issue.aiSuggestion.suggestedFix
) {
  return res.json(issue.aiSuggestion);
}

    const prompt = `
You are a senior software debugging expert.

Analyze the following bug report and provide:

1. Root cause of the issue
2. Suggested fix
3. Recommended debugging steps

Bug Title:
${title}

Description:
${description}

Steps to reproduce:
${stepsToReproduce || "Not provided"}

Environment:
${environment || "Not provided"}

IMPORTANT:
Respond ONLY with valid JSON. Do not include explanations.

JSON format:

{
 "rootCause": "short explanation",
 "suggestedFix": "clear fix recommendation",
 "debugSteps": ["step1", "step2", "step3"]
}
`;

    // const aiText = await generateAIResponse(prompt);
    const aiText = await generateAIResponse(prompt);

   

    // Extract JSON safely
    const cleaned = aiText.replace(/```json|```/g, "").trim();
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      return res.status(500).json({
        msg: "AI did not return valid JSON",
        raw: aiText
      });
    }

    const parsed = JSON.parse(jsonMatch[0]);

    // Ensure response always contains valid fields
    const result = {
      rootCause: parsed.rootCause || "AI could not determine the root cause.",
      suggestedFix: parsed.suggestedFix || "No fix suggestion generated.",
      debugSteps: Array.isArray(parsed.debugSteps) ? parsed.debugSteps : []
    };

    // Save suggestion in issue
    issue.aiSuggestion = {
      ...result,
      generatedAt: new Date()
    };

    await issue.save();

    res.json(result);

  } catch (err) {

    console.error("AI Fix Suggestion Error:", err);
    res.status(500).json({ msg: "AI fix suggestion failed" });

  }
};

exports.askIssueAI = async (req, res) => {
  try {

    const { issueId, question } = req.body;

    if (!issueId || !question) {
      return res.status(400).json({ msg: "IssueId and question required" });
    }

    const issue = await Issue.findById(issueId);

    if (!issue) {
      return res.status(404).json({ msg: "Issue not found" });
    }

    const prompt = `
You are a senior software debugging assistant.

A developer is asking a question about a bug.

Issue Context:

Title:
${issue.title}

Description:
${issue.description}

Steps to Reproduce:
${issue.stepsToReproduce || "Not provided"}

Environment:
${issue.environment || "Not provided"}

Developer Question:
${question}

Respond ONLY in JSON format.

{
 "answer": "short explanation",
 "possibleCauses": ["cause1","cause2"],
 "recommendedChecks": ["check1","check2","check3"]
}
`;

    const aiText = await generateAIResponse(prompt);

   const cleaned = aiText.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);

    res.json(parsed);

  } catch (err) {
    console.error("AI Issue Chat Error:", err);
    res.status(500).json({ msg: "AI issue assistant failed" });
  }
};

exports.analyzeIssueImpact = async (req, res) => {

  try {

    const { issueId } = req.body;

    const issue = await Issue.findById(issueId);

    if (!issue) {
      return res.status(404).json({ msg: "Issue not found" });
    }

    const prompt = `
You are a senior software architect.

Analyze the following bug and predict system impact.

Issue Title:
${issue.title}

Description:
${issue.description}

Steps to Reproduce:
${issue.stepsToReproduce || "Not provided"}

Environment:
${issue.environment || "Not provided"}

Return ONLY JSON:

{
 "affectedModules": ["module1","module2"],
 "userImpact": ["impact1","impact2"],
 "riskLevel": "LOW | MEDIUM | HIGH"
}
`;

    const aiText = await generateAIResponse(prompt);

    const cleaned = aiText.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);

    res.json(parsed);

  } catch (err) {

    console.error(err);
    res.status(500).json({ msg: "Impact analysis failed" });

  }

};

exports.generateTestCases = async (req, res) => {

  try {

    const { issueId } = req.body;

    const issue = await Issue.findById(issueId);

    if (!issue) {
      return res.status(404).json({ msg: "Issue not found" });
    }

    const prompt = `
You are a senior QA engineer.

Generate software test cases for the following bug report.

Bug Title:
${issue.title}

Description:
${issue.description}

Steps to Reproduce:
${issue.stepsToReproduce || "Not provided"}

Return ONLY JSON:

{
 "testCases":[
  {
   "title":"",
   "steps":["step1","step2","step3"],
   "expectedResult":""
  }
 ]
}
`;

    const aiText = await generateAIResponse(prompt);

    const cleaned = aiText.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);

    res.json(parsed);

  } catch (err) {

    console.error(err);
    res.status(500).json({ msg: "Test case generation failed" });

  }

};