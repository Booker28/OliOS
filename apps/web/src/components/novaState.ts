export type NovaOrbState = "idle"|"connecting"|"listening"|"thinking"|"speaking"|"muted"|"unavailable"|"error";

const transitions:Record<NovaOrbState,readonly NovaOrbState[]>={
  idle:["connecting","listening","muted","unavailable","error"],
  connecting:["idle","listening","unavailable","error"],
  listening:["thinking","idle","muted","error"],
  thinking:["speaking","idle","error"],
  speaking:["idle","listening","muted","error"],
  muted:["idle","unavailable","error"],
  unavailable:["idle","error"],
  error:["idle","connecting","unavailable"],
};

export function transitionNovaState(current:NovaOrbState,next:NovaOrbState):NovaOrbState {
  return transitions[current].includes(next)?next:current;
}
