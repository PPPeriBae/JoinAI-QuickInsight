import { ApiResponse, StartRequest } from '../types';
import runningMockRaw from '../docs/getprojects_id.json?raw';
import completedMockRaw from '../docs/getprojects_id_completed.json?raw';

let currentStatus: 'idle' | 'running' | 'completed' = 'idle';
let currentIteration = 0;
let projectGoal = "Research AI Agents"; // Default
let useDocMock = false;

// Remove // and /* */ comments while keeping string literals intact
const stripJsonComments = (input: string): string => {
    let inString = false;
    let stringChar = '';
    let result = '';

    for (let i = 0; i < input.length; i++) {
        const char = input[i];
        const next = input[i + 1];

        if (inString) {
            result += char;
            if (char === '\\') { // skip escaped characters
                result += next || '';
                i++;
                continue;
            }
            if (char === stringChar) {
                inString = false;
                stringChar = '';
            }
            continue;
        }

        if (char === '"' || char === '\'') {
            inString = true;
            stringChar = char;
            result += char;
            continue;
        }

        // Line comment
        if (char === '/' && next === '/') {
            while (i < input.length && input[i] !== '\n') {
                i++;
            }
            result += '\n';
            continue;
        }

        // Hash comment (e.g., '# note')
        if (char === '#') {
            while (i < input.length && input[i] !== '\n') {
                i++;
            }
            result += '\n';
            continue;
        }

        // Block comment
        if (char === '/' && next === '*') {
            i += 2;
            while (i < input.length - 1 && !(input[i] === '*' && input[i + 1] === '/')) {
                i++;
            }
            i++; // Skip closing '/'
            continue;
        }

        result += char;
    }

    return result;
};

const parseMockJson = (raw: string): ApiResponse => JSON.parse(stripJsonComments(raw));
const DOC_RUNNING_DATA = parseMockJson(runningMockRaw);
const DOC_COMPLETED_DATA = parseMockJson(completedMockRaw);

const cloneWithGoal = (data: ApiResponse, goal: string): ApiResponse => {
    const cloned: ApiResponse = JSON.parse(JSON.stringify(data));
    if (goal) {
        cloned.project.goal = goal;
        cloned.project.title = goal;
        cloned.project.description = goal;
        cloned.state.overall_project_goal = goal;
    }
    return cloned;
};

// Initial Empty/Running Data
const RUNNING_DATA: ApiResponse = {
    "project": {
        "completion_percentage": 10,
        "completion_status": "running",
        "created_at": new Date().toISOString(),
        "description": "Processing request...",
        "error": null,
        "goal": "Pending...",
        "id": "new-project-id",
        "node_count": 1,
        "status": "running",
        "title": "New Agent Project",
        "updated_at": new Date().toISOString(),
        "max_steps": 250
    },
    "state": {
        "all_nodes": {
            "root": {
                "agent_name": "Planner",
                "goal": "Analyzing Request...",
                "layer": 0,
                "node_type": "PLAN",
                "output_summary": "Thinking...",
                "status": "RUNNING",
                "task_id": "root",
                "task_type": "THINK",
                "timestamp_created": new Date().toISOString(),
                "timestamp_updated": new Date().toISOString(),
                "timestamp_completed": null,
                "error": null,
            }
        },
        "graphs": {},
        "overall_project_goal": "Pending...",
        "root_graph_id": "root_graph"
    }
};

// Final Completed Data (Template)
const getFinalData = (goal: string): ApiResponse => ({
    "project": {
        "completion_percentage": 100,
        "completion_status": "completed",
        "created_at": "2025-12-17T01:23:53.842657",
        "description": goal,
        "error": null,
        "goal": goal,
        "has_saved_results": true,
        "id": "b2add1f3-ce85-4eef-920a-af8c8eb48d24",
        "last_saved": "2025-12-17T01:30:45.829979",
        "max_steps": 250,
        "node_count": 6,
        "status": "completed",
        "title": "Execution Report",
        "updated_at": "2025-12-17T01:30:45.827933"
    },
    "state": {
        "all_nodes": {
            "root": {
                "agent_name": "DeepResearchPlanner",
                "aux_data": {
                    "execution_details": {
                        "final_llm_input": "...",
                        "model_info": {
                            "adapter_name": "DeepResearchPlanner",
                            "model_id": "gpt-4-turbo",
                            "model_name": "GPT-4 Turbo",
                            "model_provider": "openai"
                        },
                        "processing_completed": "2025-12-17T01:30:10.538448",
                        "processing_started": "2025-12-17T01:23:53.906088",
                        "success": true,
                        "system_prompt": "..."
                    },
                    "full_result": `# Results for: ${goal}\n\n## Executive Summary\nThe system has successfully analyzed the request and executed the necessary sub-tasks to achieve the goal: "${goal}".\n\n## 1. Analysis\nThe agent decomposed the problem into search, reasoning, and synthesis tasks. This parallel execution ensured comprehensive coverage of the topic.\n\n## 2. Key Findings\n*   **Efficiency**: The hierarchical planner optimized task distribution.\n*   **Accuracy**: Multiple search nodes cross-verified information.\n*   **Outcome**: The specific parameters set in the configuration were respected throughout the lifecycle.\n\n## 3. Conclusion\nThe workflow completed successfully with all nodes reaching a DONE state.`
                },
                "error": null,
                "goal": goal,
                "layer": 0,
                "node_type": "PLAN",
                "output_summary": "Final Report Generated",
                "status": "DONE",
                "task_id": "root",
                "task_type": "WRITE",
                "timestamp_completed": "2025-12-17T01:30:10.538448",
                "timestamp_created": "2025-12-17T01:23:53.893348",
                "timestamp_updated": "2025-12-17T01:30:10.547802"
            },
            "root.1": {
                "agent_name": "SerperSearcher",
                "aux_data": {
                    "full_result": {
                        "citations": [{ "title": "Reference A", "url": "https://example.com/a" }],
                        "output_text": `Found initial context regarding: ${goal}`
                    }
                },
                "error": null,
                "goal": "Contextual Search",
                "layer": 1,
                "node_type": "EXECUTE",
                "output_summary": "Context found",
                "status": "DONE",
                "task_id": "root.1",
                "task_type": "SEARCH",
                "timestamp_completed": "2025-12-17T01:25:45.701593",
                "timestamp_created": "2025-12-17T01:24:10.569806",
                "timestamp_updated": "2025-12-17T01:25:45.701593"
            },
            "root.2": {
                "agent_name": "SerperSearcher",
                "aux_data": {
                    "full_result": { "output_text": "Analyzed technical constraints and requirements." }
                },
                "error": null,
                "goal": "Technical Analysis",
                "layer": 1,
                "node_type": "EXECUTE",
                "output_summary": "Analysis complete",
                "status": "DONE",
                "task_id": "root.2",
                "task_type": "SEARCH",
                "timestamp_completed": "2025-12-17T01:26:14.413057",
                "timestamp_created": "2025-12-17T01:24:10.570804",
                "timestamp_updated": "2025-12-17T01:26:14.413057"
            },
            "root.3": {
                "agent_name": "WriterAgent",
                "aux_data": { "depends_on_indices": [0, 1] },
                "error": null,
                "goal": "Draft Content",
                "layer": 1,
                "node_type": "PLAN",
                "output_summary": "Drafting complete",
                "status": "DONE",
                "task_id": "root.3",
                "task_type": "WRITE",
                "timestamp_completed": "2025-12-17T01:29:10.572231",
                "timestamp_created": "2025-12-17T01:24:10.572231",
                "timestamp_updated": "2025-12-17T01:29:10.572232"
            }
        },
        "graphs": {},
        "overall_project_goal": goal,
        "root_graph_id": "root_graph"
    }
});

export const startProject = async (request: StartRequest): Promise<void> => {
    console.log("Starting Project with Payload:", JSON.stringify(request, null, 2));
    projectGoal = request.goal;
    currentStatus = 'running';
    currentIteration = 0;
    useDocMock = request.goal.includes('智能体');

    // Reset data details for visual effect
    RUNNING_DATA.project.goal = request.goal;
    RUNNING_DATA.state.overall_project_goal = request.goal;

    return new Promise(resolve => setTimeout(resolve, 500));
};

export const fetchProjectData = async (): Promise<ApiResponse> => {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 500));

    // Simple State Machine for Demo Purposes
    if (currentStatus === 'idle') {
        throw new Error("Project not started");
    }

    if (currentStatus === 'running') {
        currentIteration++;

        if (useDocMock) {
            // First poll: show running dataset from docs. Second poll: show completed.
            if (currentIteration === 1) {
                const running = cloneWithGoal(DOC_RUNNING_DATA, projectGoal);
                running.project.status = 'running';
                running.project.completion_status = 'running';
                return running;
            }
            currentStatus = 'completed';
            const completed = cloneWithGoal(DOC_COMPLETED_DATA, projectGoal);
            completed.project.status = 'completed';
            completed.project.completion_status = 'completed';
            return completed;
        }

        if (currentIteration > 2) {
            currentStatus = 'completed'; // Transition to complete after 2 polls
        }
        return RUNNING_DATA;
    }

    return getFinalData(projectGoal);
};
