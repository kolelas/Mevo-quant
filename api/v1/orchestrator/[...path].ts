import { createFirestoreOrchestratorStore } from '../../../server/orchestrator/firestoreOrchestratorStore';
import { OrchestratorService } from '../../../server/orchestrator/orchestratorService';
import { createOrchestratorVercelApp } from '../../../server/orchestrator/vercelApp';

const store = createFirestoreOrchestratorStore();
const service = new OrchestratorService(store);

export default createOrchestratorVercelApp(store, service);
