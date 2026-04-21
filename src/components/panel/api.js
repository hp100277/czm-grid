const { apiBase } = window;

export function getDatasets() {
  return fetch(`${apiBase}/dataset/list`).then((response) => response.json());
}

export function getTrajectories(dataset_id) {
  return fetch(`${apiBase}/dataset/trajectory/${dataset_id}`).then((response) => response.json());
}
