
import api from './api'

const activityLogService = {
  getAll: async () => {
    const response = await api.get('/activity-logs')
    return response.data
  },

  assignSubject: async (activityId, subjectId) => {
    const response = await api.put(
      `/activity-logs/${activityId}/subject`,
      { subjectId }
    )
    return response.data
  },
}

export default activityLogService
