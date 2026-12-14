'use strict';
const projects = {
  router: {
    type:'Model routing', title:'Smart LLM Router',
    summary:'Route simple requests quickly. Give complex ones a more capable model.',
    lead:'Not every prompt needs the most capable model. This project puts that decision in a separate routing layer.',
    flow:['Request','Complexity signals','Model tier','Fallback'],
    body:'A heuristic classifier examines signals in the incoming prompt, including its length, keywords and code patterns. The routing layer selects a tier and can escalate to another model when needed. A dashboard reports latency, token use and estimated cost.',
    label:'The trade-off', note:'Routing adds a decision before inference. A cheap first route only helps when its response is good enough; fallback is how the design handles that uncertainty.',
    stack:'Python · FastAPI · React · TypeScript', repo:'smart-llm-router'
  },
  rag:{
    type:'Retrieval', title:'ContextIQ',
    summary:'Ask a webpage a question and see the passages behind the answer.',
    lead:'A retrieval-augmented AI assistant that answers questions about a configured webpage and shows the retrieved passages.',
    flow:['Webpage','Ollama embeddings','FAISS search','Groq answer'],
    body:'LangChain loads and chunks a configured webpage. Ollama creates the embeddings and FAISS retrieves the relevant passages. Groq generates an answer from that context, and Streamlit shows the retrieved passages alongside it.',
    label:'What to evaluate', note:'A fluent response is not proof of grounding. Retrieval quality and answer support are separate questions: did the search find the right passage, and did the answer use it?',
    stack:'Python · LangChain · Ollama · FAISS · Groq · Streamlit', repo:'RAG_Project'
  },
  image:{
    type:'Image generation', title:'ImaginAI',
    summary:'A React prototype for generating and sharing images from text prompts.',
    lead:'A text-to-image prototype with a browser interface and hosted Stable Diffusion inference.',
    flow:['Prompt','React interface','Hosted inference','Generated image'],
    body:'The React interface collects the prompt and shows the generated image. The public prototype uses hosted Stable Diffusion inference and Firebase for sharing.',
    label:'Design boundary', note:'The generation service and the sharing flow solve different problems: one creates the image, the other makes it available to revisit.',
    stack:'React · Stable Diffusion · Firebase', repo:'ImaginAI'
  },
  vision:{
    type:'Computer vision', title:'Self-Drive Guardian',
    summary:'A webcam-based driver-drowsiness prototype with audio alerts.',
    lead:'SafeDrive applies object detection to webcam frames to flag signs of drowsiness.',
    flow:['Webcam','Video frames','YOLOv5','Audio alert'],
    body:'The desktop prototype uses PyTorch and YOLOv5 on webcam frames, draws detections in a Tkinter interface, and counts qualifying frames rather than separate episodes. A separate team version uses Flask to stream server-side webcam frames.',
    label:'What it is not', note:'This is a project prototype, not a validated driver-safety product. Lighting, angle and camera quality can change what the model sees.',
    stack:'Python · PyTorch · YOLOv5 · OpenCV · Tkinter', repo:'drowsy_driver'
  }
};
