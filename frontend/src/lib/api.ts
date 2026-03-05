import axios from "axios";

export const api = axios.create({
    baseURL: "http://api.autostatus.local",
    withCredentials: true,
    headers: {
        "X-Requested-With": "XMLHttpRequest",
        Accept: "application/json",
    },
});

export async function csrf() {
    await api.get("/sanctum/csrf-cookie");
}