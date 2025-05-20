import { create } from "zustand";

interface Caption {
  headLine: string;
  mainContent: string;
  hashTags: string;
}

interface Container {
  userImages: File[];
  userAccountName: string;
  userBusinessName: string;
  userBio: string;
  userCaptions: Caption[];
  setUserImages: (images: File[]) => void;
  setUserAccountName: (accountName: string) => void;
  setUserBusinessName: (businessName: string) => void;
  setUserBio: (bio: string) => void;
  setUserCaptions: (captions: Caption[]) => void;
  zustandStoreClearAll: () => void;
}

export const useZustandStore = create<Container>((set) => ({
  userImages: [],
  userAccountName: "",
  userBusinessName: "",
  userBio: "",
  userCaptions: [],
  setUserImages: (images) => set({ userImages: images }),
  setUserAccountName: (accountName) => set({ userAccountName: accountName }),
  setUserBusinessName: (businessName) =>
    set({ userBusinessName: businessName }),
  setUserBio: (bio) => set({ userBio: bio }),
  setUserCaptions: (captions) => set( {userCaptions: captions }),
  zustandStoreClearAll: () =>
    set({
      userImages: [],
      userAccountName: "",
      userBusinessName: "",
      userBio: "",
      userCaptions: [],
    }),
}));
