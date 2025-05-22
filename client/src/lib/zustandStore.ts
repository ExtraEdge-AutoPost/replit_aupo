import { create } from "zustand";

interface Caption {
  headLine: string;
  mainContent: string;
  hashTags: string;
}

interface Container {
  userInstaAccountId:number;
  userImages: File[];
  userAccountName: string;
  userBusinessName: string;
  userBio: string;
  userCaptions: Caption[];
  setuserInstaAccountId: (userInstaAccountId: number) => void;
  setUserImages: (images: File[]) => void;
  setUserAccountName: (accountName: string) => void;
  setUserBusinessName: (businessName: string) => void;
  setUserBio: (bio: string) => void;
  setUserCaptions: (captions: Caption[]) => void;
  zustandStoreClearAll: () => void;
}

export const useZustandStore = create<Container>((set) => ({
  userInstaAccountId: 0,
  userImages: [],
  userAccountName: "",
  userBusinessName: "",
  userBio: "",
  userCaptions: [],
  setuserInstaAccountId: (accountId) => set({ userInstaAccountId: accountId }),
  setUserImages: (images) => set({ userImages: images }),
  setUserAccountName: (accountName) => set({ userAccountName: accountName }),
  setUserBusinessName: (businessName) =>
    set({ userBusinessName: businessName }),
  setUserBio: (bio) => set({ userBio: bio }),
  setUserCaptions: (captions) => set( {userCaptions: captions }),
  zustandStoreClearAll: () =>
    set({
      userInstaAccountId: 0,
      userImages: [],
      userAccountName: "",
      userBusinessName: "",
      userBio: "",
      userCaptions: [],
    }),
}));
