import { defineStore } from 'pinia'

import type { Team } from '@/shared/api/types'

import { getTeamErrorKey } from '../services/teamErrors'
import * as teamService from '../services/teamService'

interface TeamState {
  teams: Team[]
  selectedTeamId: string | null
  loading: boolean
  saving: boolean
  errorKey: string | null
  noticeKey: string | null
  createForm: {
    name: string
  }
  addMemberForm: {
    identifier: string
  }
  renameForm: {
    name: string
  }
}

export const useTeamStore = defineStore('team', {
  state: (): TeamState => ({
    teams: [],
    selectedTeamId: null,
    loading: false,
    saving: false,
    errorKey: null,
    noticeKey: null,
    createForm: {
      name: '',
    },
    addMemberForm: {
      identifier: '',
    },
    renameForm: {
      name: '',
    },
  }),

  getters: {
    selectedTeam: (state): Team | null =>
      state.teams.find((team) => team.id === state.selectedTeamId) ?? null,
  },

  actions: {
    clearFeedback(): void {
      this.errorKey = null
      this.noticeKey = null
    },

    setSelectedTeam(team: Team | null): void {
      this.selectedTeamId = team?.id ?? null
      this.renameForm.name = team?.name ?? ''
      this.addMemberForm.identifier = ''
    },

    replaceTeam(team: Team): void {
      const index = this.teams.findIndex((entry) => entry.id === team.id)

      if (index >= 0) {
        this.teams.splice(index, 1, team)
      } else {
        this.teams.unshift(team)
      }

      this.setSelectedTeam(team)
    },

    selectTeam(teamId: string): void {
      const team = this.teams.find((entry) => entry.id === teamId)

      if (!team) {
        return
      }

      this.clearFeedback()
      this.setSelectedTeam(team)
    },

    async loadTeams(): Promise<void> {
      this.loading = true
      this.clearFeedback()

      try {
        this.teams = await teamService.listTeams()

        const selected =
          this.teams.find((team) => team.id === this.selectedTeamId) ?? this.teams[0] ?? null

        this.setSelectedTeam(selected)
      } catch (error) {
        this.errorKey = getTeamErrorKey(error)
      } finally {
        this.loading = false
      }
    },

    async createTeam(): Promise<void> {
      const name = this.createForm.name.trim()

      if (!name) {
        this.errorKey = 'teams.errors.requiredName'
        return
      }

      this.saving = true
      this.clearFeedback()

      try {
        const team = await teamService.createTeam(name)

        this.teams.unshift(team)
        this.setSelectedTeam(team)
        this.createForm.name = ''
        this.noticeKey = 'teams.notices.created'
      } catch (error) {
        this.errorKey = getTeamErrorKey(error)
      } finally {
        this.saving = false
      }
    },

    async addMember(): Promise<void> {
      const team = this.selectedTeam
      const identifier = this.addMemberForm.identifier.trim()

      if (!team) {
        return
      }

      if (!identifier) {
        this.errorKey = 'teams.errors.requiredIdentifier'
        return
      }

      this.saving = true
      this.clearFeedback()

      try {
        const updated = await teamService.addMember(team.id, identifier)

        this.replaceTeam(updated)
        this.noticeKey = 'teams.notices.memberAdded'
      } catch (error) {
        this.errorKey = getTeamErrorKey(error, 'teams.errors.memberExists')
      } finally {
        this.saving = false
      }
    },

    async removeMember(userId: string): Promise<void> {
      const team = this.selectedTeam

      if (!team) {
        return
      }

      this.saving = true
      this.clearFeedback()

      try {
        const updated = await teamService.removeMember(team.id, userId)

        this.replaceTeam(updated)
        this.noticeKey = 'teams.notices.memberRemoved'
      } catch (error) {
        this.errorKey = getTeamErrorKey(error)
      } finally {
        this.saving = false
      }
    },

    async renameSelectedTeam(): Promise<void> {
      const team = this.selectedTeam
      const name = this.renameForm.name.trim()

      if (!team) {
        return
      }

      if (!name) {
        this.errorKey = 'teams.errors.requiredName'
        return
      }

      this.saving = true
      this.clearFeedback()

      try {
        const updated = await teamService.renameTeam(team, name)

        this.replaceTeam(updated)
        this.noticeKey = 'teams.notices.renamed'
      } catch (error) {
        this.errorKey = getTeamErrorKey(error, 'teams.errors.versionConflict')
      } finally {
        this.saving = false
      }
    },

    async deleteSelectedTeam(): Promise<void> {
      const team = this.selectedTeam

      if (!team) {
        return
      }

      this.saving = true
      this.clearFeedback()

      try {
        await teamService.deleteTeam(team.id)

        this.teams = this.teams.filter((entry) => entry.id !== team.id)
        this.setSelectedTeam(this.teams[0] ?? null)
        this.noticeKey = 'teams.notices.deleted'
      } catch (error) {
        this.errorKey = getTeamErrorKey(error)
      } finally {
        this.saving = false
      }
    },
  },
})
