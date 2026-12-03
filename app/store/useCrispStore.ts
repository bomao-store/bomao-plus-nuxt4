// stores/authStore.ts
import {defineStore} from 'pinia'

export interface CrispStore {
    showCrisp: boolean;
}

export const useCrispStore = defineStore('crisp', {
    state: (): CrispStore => ({
        showCrisp: false,
    }),
    actions: {
        openCrisp() {
            this.showCrisp = true;
        },
        closeCrisp() {
            this.showCrisp = false;
        },
    }
})